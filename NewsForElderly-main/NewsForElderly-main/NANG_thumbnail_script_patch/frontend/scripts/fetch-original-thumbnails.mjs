import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mockArticles } from "../src/data/mockArticles.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, "..");
const outputDir = path.join(frontendRoot, "public", "images", "originals");
const manifestPath = path.join(frontendRoot, "src", "data", "originalImages.json");
const maxImageBytes = 8 * 1024 * 1024;
const timeoutMs = 20000;

function getAttribute(tag, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = tag.match(new RegExp(`\\b${escaped}\\s*=\\s*([\"'])(.*?)\\1`, "i"));
  return match?.[2]?.trim() || "";
}

function findOgImage(html, pageUrl) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const candidates = [];
  for (const tag of tags) {
    const key = (getAttribute(tag, "property") || getAttribute(tag, "name")).toLowerCase();
    if (["og:image", "og:image:url", "twitter:image", "twitter:image:src"].includes(key)) {
      const value = getAttribute(tag, "content");
      if (value) candidates.push(value);
    }
  }
  for (const raw of candidates) {
    try {
      const url = new URL(raw.replace(/&amp;/g, "&"), pageUrl);
      if (url.protocol === "https:") return url.href;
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
  return [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"].includes(ext) ? (ext === ".jpeg" ? ".jpg" : ext) : ".jpg";
}

async function fetchWithTimeout(url, options = {}) {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; NANGStudentProject/1.0)",
      "Accept": "text/html,application/xhtml+xml,image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      ...(options.headers || {})
    }
  });
}

await fs.mkdir(outputDir, { recursive: true });
let manifest = {};
try {
  manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
} catch {}

let downloaded = 0;
let skipped = 0;
let failed = 0;

for (const article of mockArticles) {
  const articleUrl = article.sourceUrl || article.externalUrl;
  if (!articleUrl) {
    console.log(`[BỎ QUA] #${article.id}: không có sourceUrl`);
    skipped++;
    continue;
  }

  try {
    console.log(`[ĐANG TÌM] #${article.id}: ${article.title}`);
    const pageResponse = await fetchWithTimeout(articleUrl);
    if (!pageResponse.ok) throw new Error(`Trang nguồn trả HTTP ${pageResponse.status}`);
    const html = await pageResponse.text();
    const imageUrl = findOgImage(html, pageResponse.url || articleUrl);
    if (!imageUrl) throw new Error("Không tìm thấy og:image trên trang nguồn");

    const imageResponse = await fetchWithTimeout(imageUrl, { headers: { "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8" } });
    if (!imageResponse.ok) throw new Error(`Ảnh nguồn trả HTTP ${imageResponse.status}`);
    const contentType = imageResponse.headers.get("content-type") || "";
    if (!contentType.toLowerCase().startsWith("image/")) throw new Error(`Content-Type không phải ảnh: ${contentType}`);
    const buffer = Buffer.from(await imageResponse.arrayBuffer());
    if (!buffer.length || buffer.length > maxImageBytes) throw new Error(`Kích thước ảnh không hợp lệ: ${buffer.length} bytes`);

    const ext = extensionFromType(contentType, imageUrl);
    const fileName = `article-${String(article.id).padStart(2, "0")}${ext}`;
    await fs.writeFile(path.join(outputDir, fileName), buffer);
    manifest[String(article.id)] = `/images/originals/${fileName}`;
    downloaded++;
    console.log(`  [OK] Đã lưu ảnh gốc: ${fileName}`);
  } catch (error) {
    failed++;
    console.log(`  [CHƯA LẤY ĐƯỢC] ${error.message}`);
  }
}

await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log("\\n========== KẾT QUẢ ==========");
console.log(`Đã tải ảnh gốc: ${downloaded}`);
console.log(`Không lấy được lần này: ${failed}`);
console.log(`Bỏ qua: ${skipped}`);
console.log(`Ảnh gốc đã lưu trong: ${path.relative(frontendRoot, outputDir)}`);
console.log("Các bài chưa tải được vẫn giữ ảnh nguồn đang có hoặc ảnh SVG dự phòng.");
