const STORAGE_KEY = "nang_read_history";

export function getReadHistory() {
  try {
    const history = localStorage.getItem(STORAGE_KEY);
    const ids = history ? JSON.parse(history) : [];
    return Array.isArray(ids) ? ids.map(Number).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function addReadArticle(id) {
  const articleId = Number(id);
  if (!articleId) return;

  const updated = [
    articleId,
    ...getReadHistory().filter((item) => item !== articleId)
  ].slice(0, 50);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function clearReadHistory() {
  localStorage.removeItem(STORAGE_KEY);
}
