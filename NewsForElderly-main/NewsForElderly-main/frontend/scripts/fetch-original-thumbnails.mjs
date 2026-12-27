import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { mockArticles } from "../src/data/mockArticles.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, "..");
const outputDir = path.join(frontendRoot, "public", "images", "originals");
const manifestPath = path.join(frontendRoot, "src", "data", "originalImages.json");
const maxImageBytes = 8 * 1024 * 1024;
const minImageBytes = 2 * 1024;
const timeoutMs = 25000;

function getAttribute(tag, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = tag.match(new RegExp(`\\b${escaped}\\s*=\\s*(["'])(.*?)\\1`, "i"));
  return match?.[2]?.trim() || "";
}

function findOgImage(html, pageUrl) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const key = (getAttribute(tag, "property") || getAttribute(tag, "name")).toLowerCase();
    if (!["og:image", "og:image:url", "twitter:image", "twitter:image:src"].includes(key)) continue;
    const raw = getAttribute(tag, "content");
    if (!raw) continue;
    try {
      const url = new URL(raw.replace(/&amp;/g, "&"), pageUrl);
      if (url.protocol === "https:" || url.protocol === "http:") return url.href;
    } catch {}
  }
  return null;
}

function extensionFromType(contentType, imageUrl) {
  const type = (contentType || "").split(";")[0].trim().toLowerCase();
  if (type === "image/jpeg" || type === "image/jpg") return ".jpg";
  if (type === "image/png") return ".png";
  if (type === "image/webp") return ".webp";
  if (type === "image/gif") return ".gif";
  if (type === "image/avif") return ".avif";
  const ext = path.extname(new URL(imageUrl).pathname).toLowerCase();
  return [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"].includes(ext)
    ? (ext === ".jpeg" ? ".jpg" : ext)
    : ".jpg";
}

async function fetchWithTimeout(url, options = {}) {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      ...(options.headers || {}),
    },
  });
}

async function downloadImage(url, referer) {
  const response = await fetchWithTimeout(url, {
    headers: referer ? { Referer: referer } : {},
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("image/")) {
    throw new Error(`Content-Type không phải ảnh (${contentType || "không rõ"})`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < minImageBytes || buffer.length > maxImageBytes) {
    throw new Error(`Kích thước ảnh không hợp lệ (${buffer.length} bytes)`);
  }
  return { buffer, contentType, hash: crypto.createHash("sha256").update(buffer).digest("hex") };
}

async function readManifest() {
  try {
    return JSON.parse(await fs.readFile(manifestPath, "utf8"));
  } catch {
    return {};
  }
}

async function removeOldFilesForArticle(id) {
  const prefix = `article-${String(id).padStart(2, "0")}.`;
  const files = await fs.readdir(outputDir).catch(() => []);
  await Promise.all(files.filter((name) => name.startsWith(prefix)).map((name) =>
    fs.rm(path.join(outputDir, name), { force: true })
  ));
}

await fs.mkdir(outputDir, { recursive: true });
const manifest = await readManifest();
const seenHashes = new Map();
let downloaded = 0;
let failed = 0;
let skipped = 0;

// Remove old local mappings whose files are byte-for-byte duplicates across article IDs.
// The reported 41-50 files shared one SHA-256 hash, so this clears those bad mappings
// before trying each article's own image URL again.
const existingByHash = new Map();
for (const [id, publicPath] of Object.entries(manifest)) {
  if (typeof publicPath !== "string" || !publicPath.startsWith("/images/originals/")) continue;
  const filePath = path.join(frontendRoot, "public", publicPath.replace(/^\//, ""));
  try {
    const buffer = await fs.readFile(filePath);
    const hash = crypto.createHash("sha256").update(buffer).digest("hex");
    if (!existingByHash.has(hash)) existingByHash.set(hash, []);
    existingByHash.get(hash).push({ id, filePath, publicPath });
  } catch {
    delete manifest[id];
  }
}
for (const [hash, entries] of existingByHash.entries()) {
  if (entries.length < 2) continue;
  console.log(`[DỌN ẢNH TRÙNG] Các bài ${entries.map((entry) => `#${entry.id}`).join(", ")} đang dùng cùng một file ảnh; xóa ánh xạ cũ để tải lại ảnh riêng.`);
  for (const entry of entries) {
    delete manifest[entry.id];
    await fs.rm(entry.filePath, { force: true });
  }
}

for (const article of mockArticles) {
  const pageUrl = article.sourceUrl || article.externalUrl || "";
  const candidates = [];

  // IMPORTANT: article.image is the image URL belonging to this individual article.
  // Prefer it before page-level og:image, which may be a generic image shared by a site.
  if (typeof article.image === "string" && /^https?:\/\//i.test(article.image)) {
    candidates.push({ url: article.image, label: "ảnh image trong dữ liệu bài viết" });
  }

  console.log(`[ĐANG TÌM] #${article.id}: ${article.title}`);
  let ogCandidate = null;
  let lastError = "Không có URL ảnh phù hợp";
  let saved = false;

  // Attempt 1: direct article.image from the article record.
  // This is important for sites whose page-level og:image is a shared generic banner.
  const attempts = [...candidates];
  for (const candidate of attempts) {
    try {
      const image = await downloadImage(candidate.url, pageUrl || undefined);
      const duplicateOf = seenHashes.get(image.hash);
      if (duplicateOf) {
        lastError = `Ảnh trùng nội dung với bài #${duplicateOf}; bỏ qua để tránh dùng chung thumbnail`;
        continue;
      }

      const ext = extensionFromType(image.contentType, candidate.url);
      const fileName = `article-${String(article.id).padStart(2, "0")}${ext}`;
      await removeOldFilesForArticle(article.id);
      await fs.writeFile(path.join(outputDir, fileName), image.buffer);
      manifest[String(article.id)] = `/images/originals/${fileName}`;
      seenHashes.set(image.hash, article.id);
      downloaded++;
      saved = true;
      console.log(`  [OK] ${fileName} (${image.buffer.length} bytes) – ${candidate.label}`);
      break;
    } catch (error) {
      lastError = `${candidate.label}: ${error.message}`;
    }
  }

  // Attempt 2: only if the article-specific image failed, inspect the source page's og:image.
  if (!saved && pageUrl) {
    try {
      const pageResponse = await fetchWithTimeout(pageUrl);
      if (!pageResponse.ok) throw new Error(`Trang nguồn trả HTTP ${pageResponse.status}`);
      const html = await pageResponse.text();
      ogCandidate = findOgImage(html, pageResponse.url || pageUrl);
      if (ogCandidate && !candidates.some((item) => item.url === ogCandidate)) {
        try {
          const image = await downloadImage(ogCandidate, pageUrl);
          const duplicateOf = seenHashes.get(image.hash);
          if (duplicateOf) {
            lastError = `og:image trùng nội dung với bài #${duplicateOf}; không dùng ảnh chung`;
          } else {
            const ext = extensionFromType(image.contentType, ogCandidate);
            const fileName = `article-${String(article.id).padStart(2, "0")}${ext}`;
            await removeOldFilesForArticle(article.id);
            await fs.writeFile(path.join(outputDir, fileName), image.buffer);
            manifest[String(article.id)] = `/images/originals/${fileName}`;
            seenHashes.set(image.hash, article.id);
            downloaded++;
            saved = true;
            console.log(`  [OK] ${fileName} (${image.buffer.length} bytes) – og:image dự phòng`);
          }
        } catch (error) {
          lastError = `og:image: ${error.message}`;
        }
      } else if (!ogCandidate) {
        lastError = "Không tìm thấy og:image trên trang nguồn";
      }
    } catch (error) {
      lastError = `Không đọc được trang nguồn: ${error.message}`;
    }
  }

  if (!saved) {
    failed++;
    console.log(`  [CHƯA LẤY ĐƯỢC] ${lastError}`);
    // Preserve any pre-existing unique local image if this run cannot fetch a replacement.
    // Duplicate local images were already removed by the cleanup pass above.
  }
}

await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log("\n========== KẾT QUẢ ==========");
console.log(`Đã tải ảnh riêng: ${downloaded}`);
console.log(`Chưa tải được/ảnh trùng: ${failed}`);
console.log(`Bỏ qua: ${skipped}`);
console.log(`Danh sách ảnh: ${path.relative(frontendRoot, manifestPath)}`);
console.log("Lưu ý: script ưu tiên article.image riêng của từng bài, chỉ dùng og:image làm dự phòng.");
