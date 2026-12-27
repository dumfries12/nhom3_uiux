
import { useState } from "react";
import { Link } from "react-router-dom";

import NewsCard from "../components/NewsCard";
import Icon from "../components/Icon";
import { mockArticles } from "../data/mockArticles";
import {
  getSavedArticles,
  toggleSavedArticle
} from "../utils/bookmarks";

function SavedArticles() {
  // Danh sách ID các bài đã lưu
  const [savedIds, setSavedIds] = useState(
    () => getSavedArticles()
  );

  // Tìm các bài báo tương ứng
  const savedArticles = mockArticles.filter((article) =>
    savedIds.includes(article.id)
  );

  // Bỏ lưu một bài báo
  const handleRemove = (id) => {
    toggleSavedArticle(id);

    setSavedIds((current) =>
      current.filter((item) => item !== id)
    );
  };

  return (
    <main className="saved-page">
      <Link to="/" className="back-link">
        <Icon name="arrow-left" size={18} /> Quay về trang chủ
      </Link>

      <h1
  style={{
    display: "flex",
    alignItems: "center",
    gap: "15px"
  }}
>
  <Icon name="bookmark" size={40} />

  Bài viết đã lưu
</h1>

      {savedArticles.length === 0 ? (
        <p>Bạn chưa lưu bài viết nào.</p>
      ) : (
        <div className="news-grid">
          {savedArticles.map((article) => (
            <div className="saved-item" key={article.id}>
              <NewsCard
                id={article.id}
                image={article.image}
                title={article.title}
                description={article.description}
              />

              <button
                type="button"
                className="remove-save-button"
                onClick={() => handleRemove(article.id)}
              >
                <Icon name="trash" size={17} /> Bỏ lưu
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default SavedArticles;
