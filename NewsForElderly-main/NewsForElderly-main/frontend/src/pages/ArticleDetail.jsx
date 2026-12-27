import VoiceSettings from "../components/VoiceSettings";
import { loadVoiceSettings } from "../utils/voiceSettings";
import {
  useCallback,
  useEffect,
  useState
} from "react";

import {
  Link,
  useParams,
  useNavigate
} from "react-router-dom";

import AudioPlayer from "../components/AudioPlayer";
import BrandIcon from "../components/BrandIcon";
import Icon from "../components/Icon";
import ArticleImage from "../components/ArticleImage";

import { mockArticles } from "../data/mockArticles";

import {
  isArticleSaved,
  toggleSavedArticle
} from "../utils/bookmarks";

import { addReadArticle } from "../utils/readHistory";
import { useVoiceSearch } from "../utils/useVoiceSearch";

// =====================================
// TÌM KIẾM KHÔNG PHÂN BIỆT DẤU
// =====================================

function normalizeText(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

// =====================================
// TÍNH THỜI GIAN ĐỌC
// =====================================

function getReadingTime(article) {
  const text = [
    article.title,
    article.description,
    article.content
  ].join(" ");

  const words = text.trim().split(/\s+/).length;

  return Math.max(1, Math.ceil(words / 180));
}

// =====================================
// TRANG CHI TIẾT BÀI BÁO
// =====================================

function ArticleDetail({
  fontSize = 22,
  setFontSize,
  highContrast,
  setHighContrast
}) {
  const { id } = useParams();

  const navigate = useNavigate();

  const [saved, setSaved] = useState(
    () => isArticleSaved(id)
  );
  const [voiceSettings, setVoiceSettings] = useState(loadVoiceSettings);

  const [searchTerm, setSearchTerm] = useState("");
  const [searchFocused, setSearchFocused] =
    useState(false);

  // Tìm kiếm bằng giọng nói

  const onVoiceResult = useCallback((text) => {
    setSearchTerm(text);
    setSearchFocused(true);
  }, []);

  const {
    listening,
    supported,
    toggleListening
  } = useVoiceSearch(onVoiceResult);

  // Tìm bài báo hiện tại

  const article = mockArticles.find(
    (item) => item.id === Number(id)
  );

  // Cập nhật khi chuyển sang bài báo khác

  useEffect(() => {
    setSaved(isArticleSaved(id));

    addReadArticle(id);

    setSearchTerm("");
    setSearchFocused(false);

    window.scrollTo(0, 0);
  }, [id]);

  // Lưu hoặc bỏ lưu bài báo

  function handleSaveArticle() {
    setSaved(toggleSavedArticle(id));
  }

  // Kết quả tìm kiếm

  const searchResults = mockArticles.filter((item) => {
    const keyword = normalizeText(searchTerm.trim());

    if (!keyword) return false;

    return (
      normalizeText(item.title).includes(keyword) ||
      normalizeText(item.description).includes(keyword)
    );
  });

  // Bài viết liên quan

  const relatedArticles = mockArticles
    .filter((item) => item.id !== Number(id) && item.category === article?.category)
    .slice(0, 4);

  // Không tìm thấy bài báo

  if (!article) {
    return (
      <main className="nang-article-not-found">
        <h1>Không tìm thấy bài viết</h1>

        <Link to="/" className="back-link">
          <Icon name="arrow-left" size={18} /> Quay về trang chủ
        </Link>
      </main>
    );
  }

  const readingTime = getReadingTime(article);

  return (
    <div className="nang-article-page">

      {/* =================================
          HEADER TRANG ĐỌC BÁO
         ================================= */}

      <header className="nang-article-header">

        {/* LOGO - QUAY VỀ TRANG CHỦ */}

        <Link
          to="/"
          className="nang-article-logo"
          title="Quay về trang chủ NẮNG"
          aria-label="NẮNG - Quay về trang chủ"
        >
          <BrandIcon dark={highContrast} />

          <span className="nang-brand-copy">
            <span>NẮNG</span>
            <small>Về trang chủ</small>
          </span>
        </Link>

        <p className="nang-article-tagline">
          Website đọc báo dành cho người cao tuổi
        </p>

        {/* Ô TÌM KIẾM */}

        <div className="nang-article-search">

          <label
            className="nang-sr-only"
            htmlFor="article-search"
          >
            Tìm kiếm bài báo
          </label>

          <span
            className="nang-article-search-icon"
            aria-hidden="true"
          >
            <Icon name="search" size={21} />
          </span>

          <input
            id="article-search"
            type="search"
            placeholder="Tìm kiếm bài báo, chủ đề..."
            value={searchTerm}
            autoComplete="off"

            onFocus={() => setSearchFocused(true)}

            onBlur={(event) => {
              if (
                !event.currentTarget.parentElement.contains(
                  event.relatedTarget
                )
              ) {
                setSearchFocused(false);
              }
            }}

            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSearchFocused(true);
            }}

            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                searchResults.length > 0
              ) {
                navigate(
                  `/article/${searchResults[0].id}`
                );

                setSearchFocused(false);
              }

              if (e.key === "Escape") {
                setSearchFocused(false);
                e.currentTarget.blur();
              }
            }}
          />

          {/* MICRO TÌM KIẾM */}

          {supported && (
            <button
              type="button"
              className={`nang-article-voice ${
                listening ? "is-listening" : ""
              }`}

              aria-label={
                listening
                  ? "Dừng nhập bằng giọng nói"
                  : "Tìm bằng giọng nói"
              }

              aria-pressed={listening}
              onClick={toggleListening}
            >
              <Icon name="mic" size={23} strokeWidth={1.9} />
            </button>
          )}

          {/* XÓA TỪ KHÓA */}

          {searchTerm && (
            <button
              type="button"
              className="nang-search-clear"
              aria-label="Xóa từ khóa"
              onClick={() => setSearchTerm("")}
            >
              <Icon name="x" size={18} />
            </button>
          )}

          {/* KẾT QUẢ TÌM KIẾM */}

          {searchFocused && searchTerm.trim() && (
            <div
              className="nang-article-search-results"
              aria-label="Kết quả tìm kiếm"
            >
              {searchResults.length === 0 ? (
                <p>
                  Không tìm thấy bài viết phù hợp.
                </p>
              ) : (
                searchResults.map((item) => (
                  <Link
                    key={item.id}
                    to={`/article/${item.id}`}

                    onClick={() => {
                      setSearchTerm("");
                      setSearchFocused(false);
                    }}
                  >
                    <span>{item.category}</span>
                    <strong>{item.title}</strong>
                  </Link>
                ))
              )}
            </div>
          )}

        </div>
      </header>

      {/* =================================
          NỘI DUNG BÀI BÁO
         ================================= */}

      <main className="nang-article-layout">

        {/* CỘT TRÁI */}

        <article className="nang-article-main">

          <span className="nang-article-badge">
            {article.category}
          </span>

          <h1>{article.title}</h1>

          {/* NGUỒN BÀI BÁO */}

          <div className="nang-article-meta">
            <span>
              Nguồn: {article.source || "NẮNG"}
            </span>

            {article.sourceDate && (
              <>
                <span className="nang-meta-divider">|</span>
                <span>Ngày nguồn: {article.sourceDate}</span>
              </>
            )}

            <span className="nang-meta-divider">|</span>
            <span>Khoảng {readingTime} phút đọc</span>
          </div>

          {/* HÌNH ẢNH */}

          <figure className="nang-article-figure">

            <ArticleImage
              articleId={article.id}
              src={article.image}
              alt={article.title}
              className="nang-article-image"
              loading="eager"
            />

          </figure>

          {/* MÔ TẢ BÀI BÁO */}

          {article.description && (
            <p className="nang-article-lead">
              {article.description}
            </p>
          )}

          {/* NỘI DUNG CHI TIẾT */}

          <div
            className="nang-article-body"
            style={{ fontSize: `${fontSize}px` }}
          >
            {String(article.content ?? "")
              .split(/\n+/)
              .filter((paragraph) => paragraph.trim())
              .map((paragraph, index) => (
                <p key={index}>
                  {paragraph.trim()}
                </p>
              ))}
          </div>

        </article>

        {/* =================================
            CỘT PHẢI
           ================================= */}

        <aside
          className="nang-article-sidebar"
          aria-label="Thông tin và bài viết liên quan"
        >

          {/* THÔNG TIN BÀI BÁO */}

          <section className="nang-sidebar-card">
            <h2><Icon name="info" size={19} /> Thông tin bài viết</h2>

            <div className="nang-sidebar-content">

              <p>
                <Icon name="folder" size={18} />

                <span>
                  Danh mục:
                  <strong> {article.category}</strong>
                </span>
              </p>

              <p>
                <Icon name="newspaper" size={18} />

                <span>
                  Nguồn:

                  {article.sourceUrl ? (
                    <a
                      href={article.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {" "}
                      <strong>{article.source}</strong>
                    </a>
                  ) : (
                    <strong>
                      {" "}{article.source || "NẮNG"}
                    </strong>
                  )}
                </span>
              </p>

              <p>
                <Icon name="clock" size={18} />

                <span>
                  Thời gian đọc:

                  <strong>
                    {" "}khoảng {readingTime} phút
                  </strong>
                </span>
              </p>

              {article.sourceDate && (
                <p>
                  <Icon name="calendar" size={18} />

                  <span>
                    Ngày nguồn:

                    <strong>
                      {" "}{article.sourceDate}
                    </strong>
                  </span>
                </p>
              )}

            </div>
          </section>

          {/* BÀI VIẾT LIÊN QUAN */}

          <section className="nang-sidebar-card">

            <h2>Bài viết liên quan</h2>

            <div className="nang-related-list">

              {relatedArticles.length === 0 ? (
                <p className="nang-no-related">
                  Chưa có bài viết liên quan.
                </p>
              ) : (
                relatedArticles.map((item) => (
                  <Link
                    key={item.id}
                    to={`/article/${item.id}`}
                    className="nang-related-item"
                  >
                    <ArticleImage
                      articleId={item.id}
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                    />

                    <div>
                      <span>{item.category}</span>
                      <strong>{item.title}</strong>
                    </div>

                  </Link>
                ))
              )}

            </div>

          </section>

        </aside>
      </main>

      {/* =================================
          THANH CÔNG CỤ NỔI
         ================================= */}

      <div
        className="reader-toolbar"
        role="toolbar"
        aria-label="Công cụ hỗ trợ đọc báo"
      >

        {/* GIẢM CHỮ */}

        <button
          type="button"
          disabled={fontSize <= 18}
          onClick={() =>
            setFontSize((size) =>
              Math.max(18, size - 2)
            )
          }
        >
          A− Giảm chữ
        </button>

        {/* KHÔI PHỤC CỠ CHỮ */}

        <button
          type="button"
          onClick={() => setFontSize(22)}
          title="Đặt lại cỡ chữ"
        >
          {fontSize}px
        </button>

        {/* TĂNG CHỮ */}

        <button
          type="button"
          disabled={fontSize >= 32}
          onClick={() =>
            setFontSize((size) =>
              Math.min(32, size + 2)
            )
          }
        >
          A+ Tăng chữ
        </button>

        {/* LƯU BÀI */}

        
<button
  type="button"
  className="save-button"
  aria-pressed={saved}
  onClick={handleSaveArticle}
  style={{
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px"
  }}
>
  <Icon name="bookmark" size={22} fill={saved ? "currentColor" : "none"} />

  {saved ? "Đã lưu" : "Lưu bài"}
</button>

        {/* CHẾ ĐỘ SÁNG TỐI DÙNG CHUNG */}

        <button
          type="button"
          className="contrast-button"
          aria-pressed={highContrast}
          onClick={() =>
            setHighContrast((current) => !current)
          }
        >
          <Icon name={highContrast ? "sun" : "moon"} size={18} />
          {highContrast ? "Chế độ thường" : "Chế độ tối"}
        </button>

        {/* ĐỌC BÁO BẰNG GIỌNG NÓI */}

        <AudioPlayer
          key={article.id}
          text={[article.title, article.description, article.content]
            .filter(Boolean)
            .join(".\n\n")}
          settings={voiceSettings}
        />

        <VoiceSettings onApply={setVoiceSettings} />

      </div>
    </div>
  );
}

export default ArticleDetail;
