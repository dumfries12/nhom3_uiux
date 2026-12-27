
const STORAGE_KEY = "nang_saved_articles";

// Lấy danh sách ID bài báo đã lưu
export function getSavedArticles() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

// Kiểm tra một bài báo đã được lưu chưa
export function isArticleSaved(id) {
  return getSavedArticles().includes(Number(id));
}

// Lưu hoặc bỏ lưu bài báo
export function toggleSavedArticle(id) {
  const articleId = Number(id);
  const saved = getSavedArticles();

  const updated = saved.includes(articleId)
    ? saved.filter((item) => item !== articleId)
    : [...saved, articleId];

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  return updated.includes(articleId);
}
