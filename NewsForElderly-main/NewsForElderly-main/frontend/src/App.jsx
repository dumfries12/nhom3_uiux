
import { useEffect, useLayoutEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Link
} from "react-router-dom";

import { LichTa } from "@lichta/core";

import "./App.css";
import "./NangTheme.css";

import BrandIcon from "./components/BrandIcon";
import Icon from "./components/Icon";
import ArticleImage from "./components/ArticleImage";
import ArticleDetail from "./pages/ArticleDetail";
import SavedArticles from "./pages/SavedArticles";
import { mockArticles } from "./data/mockArticles";
import { useVoiceSearch } from "./utils/useVoiceSearch";

import {
  clearReadHistory,
  getReadHistory
} from "./utils/readHistory";

// =====================================
// DANH SÁCH THÀNH PHỐ
// =====================================

const CITIES = [
  { name: "Hà Nội", lat: 21.0285, lon: 105.8542 },
  { name: "Hồ Chí Minh", lat: 10.8231, lon: 106.6297 },
  { name: "Đà Nẵng", lat: 16.0544, lon: 108.2022 },
  { name: "Hải Phòng", lat: 20.8449, lon: 106.6881 },
  { name: "Huế", lat: 16.4637, lon: 107.5909 },
  { name: "Cần Thơ", lat: 10.0452, lon: 105.7469 }
];

function normalizeText(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

// =====================================
// THỜI TIẾT
// =====================================

function weatherDescription(code) {
  if (code === 0) return "Trời quang";
  if ([1, 2].includes(code)) return "Ít mây";
  if (code === 3) return "Nhiều mây";
  if ([45, 48].includes(code)) return "Có sương mù";

  if ([51, 53, 55, 56, 57].includes(code)) {
    return "Mưa phùn";
  }

  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return "Có mưa";
  }

  if ([95, 96, 99].includes(code)) return "Có dông";

  return "Thời tiết hiện tại";
}

function weatherIcon(code) {
  if (code === 0) return "sun";
  if ([1, 2].includes(code)) return "cloud-sun";
  if (code === 3) return "cloud";
  if ([45, 48].includes(code)) return "cloud-fog";
  if ([95, 96, 99].includes(code)) return "cloud-lightning";
  if (code >= 51 && code <= 82) return "cloud-rain";
  return "cloud-sun";
}

function WeatherBox() {
  const [city, setCity] = useState("Hà Nội");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadWeather() {
      const selected = CITIES.find(
        (item) => item.name === city
      );

      setLoading(true);
      setError(false);
      setWeather(null);

      const params = new URLSearchParams({
        latitude: String(selected.lat),
        longitude: String(selected.lon),
        current: "temperature_2m,weather_code",
        timezone: "Asia/Ho_Chi_Minh"
      });

      try {
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?${params}`,
          { signal: controller.signal }
        );

        if (!response.ok) throw new Error("Lỗi API");

        const data = await response.json();

        if (!data.current) {
          throw new Error("Thiếu dữ liệu");
        }

        if (!controller.signal.aborted) {
          setWeather(data.current);
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadWeather();

    return () => controller.abort();
  }, [city]);

  return (
    <section className="nang-weather-box">
      <div className="nang-weather-location">
        <Icon name="map-pin" size={17} />

        <select
          aria-label="Chọn thành phố xem thời tiết"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        >
          {CITIES.map((item) => (
            <option key={item.name} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      <div
        className="nang-weather-summary"
        aria-live="polite"
      >
        {loading ? (
          <span className="nang-widget-message">
            Đang tải...
          </span>
        ) : error ? (
          <span className="nang-widget-message">
            Chưa tải được thời tiết
          </span>
        ) : (
          <>
            <span
              className="nang-weather-icon"
              aria-hidden="true"
            >
              <Icon name={weatherIcon(weather.weather_code)} size={34} strokeWidth={1.8} />
            </span>

            <div>
              <strong>
                {Math.round(weather.temperature_2m)}°C
              </strong>

              <small>
                {weatherDescription(weather.weather_code)}
              </small>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

// =====================================
// LỊCH ÂM DƯƠNG
// =====================================

function vietnamToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return {
    day: Number(values.day),
    month: Number(values.month),
    year: Number(values.year)
  };
}

function CalendarBox() {
  const [today, setToday] = useState(vietnamToday);

  useEffect(() => {
    const interval = setInterval(() => {
      setToday(vietnamToday());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const date = new Date(
    Date.UTC(today.year, today.month - 1, today.day)
  );

  const weekday = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    timeZone: "UTC"
  }).format(date);

  let lunar = null;

  try {
    lunar = LichTa.toLunar(
      today.day,
      today.month,
      today.year
    );
  } catch (error) {
    console.error("Không thể tính âm lịch:", error);
  }

  return (
    <section
      className="nang-calendar-box"
      aria-label="Lịch âm và dương"
    >
      <span className="nang-calendar-icon" aria-hidden="true">
        <Icon name="calendar" size={25} strokeWidth={1.8} />
      </span>

      <div>
        <strong>
          {weekday}, {String(today.day).padStart(2, "0")}/
          {String(today.month).padStart(2, "0")}/
          {today.year}
        </strong>

        <small>
          {lunar
            ? `Âm lịch: ${lunar.day}/${lunar.month}/${lunar.year}`
            : "Chưa có thông tin âm lịch"}
        </small>
      </div>
    </section>
  );
}

// =====================================
// TÌM KIẾM VÀ MICRO
// =====================================


function SearchButton({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);

  const {
    listening,
    supported,
    toggleListening
  } = useVoiceSearch(onChange);

  function closeSearch() {
    if (listening) {
      toggleListening();
    }

    setIsOpen(false);
    onChange("");
  }

  function toggleSearch() {
    if (isOpen) {
      closeSearch();
    } else {
      setIsOpen(true);
    }
  }

  return (
    <div className="nang-search">

      <div
        className={`nang-compact-search ${
          isOpen ? "is-open" : ""
        }`}
      >

        {/* NÚT KÍNH LÚP */}

        <button
          type="button"
          className="nang-search-toggle"
          onClick={toggleSearch}
          aria-expanded={isOpen}
          aria-label={
            isOpen
              ? "Đóng tìm kiếm"
              : "Mở tìm kiếm"
          }
          title={
            isOpen
              ? "Đóng tìm kiếm"
              : "Mở tìm kiếm"
          }
        >
          <Icon name="search" size={23} />
        </button>

        {/* Ô NHẬP TỪ KHÓA VÀ MICRO */}

        {isOpen && (
          <div className="nang-search-content">

            <input
              type="search"
              placeholder="Tìm kiếm tin tức..."
              aria-label="Tìm kiếm bài báo"
              value={value}
              autoFocus
              onChange={(e) =>
                onChange(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  closeSearch();
                }
              }}
            />

            {/* MICRO BÊN TRONG THANH TÌM KIẾM */}

            <button
              type="button"
              className={`nang-search-mic ${
                listening ? "is-listening" : ""
              }`}
              disabled={!supported}
              aria-pressed={listening}
              aria-label={
                listening
                  ? "Dừng tìm kiếm bằng giọng nói"
                  : "Tìm kiếm bằng giọng nói"
              }
              title="Tìm kiếm bằng giọng nói"
              onClick={toggleListening}
            >
              <Icon name="mic" size={23} strokeWidth={1.9} />
            </button>

          </div>
        )}

      </div>
    </div>
  );
}


// =====================================
// BÀI BÁO NỔI BẬT
// =====================================

function FeaturedArticle({ article }) {
  return (
    <article className="nang-feature-card">
      <Link
        to={`/article/${article.id}`}
        className="nang-feature-image-link"
        aria-label={`Đọc bài ${article.title}`}
      >
        <ArticleImage articleId={article.id} src={article.image} alt={article.title} />
      </Link>

      <div className="nang-feature-info">
        <span className="nang-category-tag">
          {article.category}
        </span>

        <h3>
          <Link to={`/article/${article.id}`}>
            {article.title}
          </Link>
        </h3>

        <p>{article.description}</p>

        <Link
          className="nang-read-link"
          to={`/article/${article.id}`}
        >
          <>Đọc bài viết <Icon name="arrow-right" size={16} /></>
        </Link>
      </div>
    </article>
  );
}

// =====================================
// BÀI BÁO PHỤ
// =====================================

function SmallArticle({ article }) {
  return (
    <article className="nang-small-card">
      <Link
        className="nang-small-image-link"
        to={`/article/${article.id}`}
      >
        <ArticleImage articleId={article.id} src={article.image} alt={article.title} />
      </Link>

      <div className="nang-small-info">
        <span className="nang-category-tag">
          {article.category}
        </span>

        <h3>
          <Link to={`/article/${article.id}`}>
            {article.title}
          </Link>
        </h3>

        <p>{article.description}</p>

        <Link
          className="nang-read-link"
          to={`/article/${article.id}`}
        >
          <>Đọc bài viết <Icon name="arrow-right" size={16} /></>
        </Link>
      </div>
    </article>
  );
}

// =====================================
// TRANG CHỦ
// =====================================

function Home({
  fontSize,
  setFontSize,
  highContrast,
  setHighContrast
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState("Tất cả");
  const [activeNav, setActiveNav] =
    useState("Trang chủ");

  const filteredArticles = mockArticles.filter((article) => {
    const keyword = normalizeText(searchTerm.trim());

    const matchesSearch =
      normalizeText(article.title).includes(keyword) ||
      normalizeText(article.description).includes(keyword);

    const matchesCategory =
      selectedCategory === "Tất cả" ||
      article.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const firstArticle = filteredArticles[0];
  const otherArticles = filteredArticles.slice(1, 3);
  const moreArticles = filteredArticles.slice(3);

  function selectCategory(category, label) {
    setSelectedCategory(category);
    setActiveNav(label);

    document.getElementById("tin-tuc")?.scrollIntoView({
      behavior: "smooth"
    });
  }

  return (
    <div className="home-page nang-home">

      {/* ĐẦU TRANG */}

      <header className="nang-home-header">
        <Link className="nang-logo" to="/">
          <BrandIcon dark={highContrast} />

          <span className="nang-brand-copy">
            <span>NẮNG</span>
            <small>
              Website đọc báo cho người cao tuổi
            </small>
          </span>
        </Link>

        <SearchButton
          value={searchTerm}
          onChange={setSearchTerm}
        />

        <WeatherBox />
        <CalendarBox />
      </header>

      {/* THANH ĐIỀU HƯỚNG */}

      <nav
        className="nang-main-nav"
        aria-label="Điều hướng chính"
      >
        <button
          type="button"
          className={
            activeNav === "Trang chủ"
              ? "nang-nav-active"
              : ""
          }
          onClick={() => {
            setSelectedCategory("Tất cả");
            setActiveNav("Trang chủ");
            setSearchTerm("");
            window.scrollTo(0, 0);
          }}
        >
          <Icon name="home" size={19} />
          Trang chủ
        </button>

        {[
          ["Tin tức", "Tin tức", "newspaper"],
          ["Sức khỏe", "Sức khỏe", "heart"],
          ["Văn hóa", "Văn hóa", "book-open"],
          ["Công nghệ", "Công nghệ", "cpu"]
        ].map(([category, label, icon]) => (
          <button
            key={label}
            type="button"
            className={
              activeNav === label
                ? "nang-nav-active"
                : ""
            }
            onClick={() =>
              selectCategory(category, label)
            }
          >
            <Icon name={icon} size={19} />
            {label}
          </button>
        ))}

        <Link to="/stories">
          <Icon name="landmark" size={19} />
          Truyện lịch sử
        </Link>

        <Link to="/saved">
  <Icon name="bookmark" size={22} />

  Bài đã lưu
</Link>

        <Link to="/history">
          <Icon name="clock" size={19} />
          Bài đã đọc
        </Link>
      </nav>

      {/* NỘI DUNG TIN TỨC */}

      <main className="nang-main-content">
        <section id="tin-tuc">

          <div className="nang-news-heading">
            <h1>
              {selectedCategory === "Tất cả"
                ? "Tin tức mới nhất"
                : selectedCategory === "Tin tức"
                  ? "Tin tức mới nhất"
                  : selectedCategory}
            </h1>
          </div>

          {filteredArticles.length === 0 ? (
            <p className="nang-empty-news">
              Chưa tìm thấy bài báo phù hợp.
              Hãy thử từ khóa hoặc danh mục khác.
            </p>
          ) : (
            <div className="nang-news-layout">

              <FeaturedArticle article={firstArticle} />

              {otherArticles.length > 0 && (
                <div className="nang-side-articles">
                  {otherArticles.map((article) => (
                    <SmallArticle
                      key={article.id}
                      article={article}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {moreArticles.length > 0 && (
            <div className="nang-more-articles">
              {moreArticles.map((article) => (
                <SmallArticle
                  key={article.id}
                  article={article}
                />
              ))}
            </div>
          )}

        </section>
      </main>

      {/* THANH CÔNG CỤ NỔI */}

      <div
        className="reader-toolbar"
        role="toolbar"
        aria-label="Công cụ hỗ trợ đọc báo"
      >
        <button
          type="button"
          disabled={fontSize <= 18}
          onClick={() =>
            setFontSize((size) => Math.max(18, size - 2))
          }
        >
          A− Giảm chữ
        </button>

        <button
          type="button"
          onClick={() => setFontSize(22)}
          title="Khôi phục cỡ chữ mặc định"
        >
          {fontSize}px
        </button>

        <button
          type="button"
          disabled={fontSize >= 32}
          onClick={() =>
            setFontSize((size) => Math.min(32, size + 2))
          }
        >
          A+ Tăng chữ
        </button>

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
      </div>

    </div>
  );
}

// =====================================
// TRANG LỊCH SỬ BÀI ĐÃ ĐỌC
// =====================================

function HistoryPage() {
  const [historyIds, setHistoryIds] = useState(
    () => getReadHistory()
  );

  const historyArticles = historyIds
    .map((id) =>
      mockArticles.find((article) => article.id === id)
    )
    .filter(Boolean);

  function clearHistory() {
    clearReadHistory();
    setHistoryIds([]);
  }

  return (
    <main className="nang-history-page">
      <Link to="/" className="back-link">
        <Icon name="arrow-left" size={18} /> Quay về trang chủ
      </Link>

      <div className="nang-history-heading">
        <h1
  style={{
    display: "flex",
    alignItems: "center",
    gap: "15px"
  }}
>
  <Icon name="history" size={40} />

  Bài viết đã đọc
</h1>

        {historyArticles.length > 0 && (
          <button type="button" onClick={clearHistory}>
            Xóa lịch sử
          </button>
        )}
      </div>

      {historyArticles.length === 0 ? (
        <p>Bạn chưa đọc bài viết nào.</p>
      ) : (
        <div className="nang-history-list">
          {historyArticles.map((article) => (
            <Link
              key={article.id}
              to={`/article/${article.id}`}
              className="nang-history-item"
            >
              <ArticleImage articleId={article.id} src={article.image} alt={article.title} />

              <div>
                <span>{article.category}</span>
                <strong>{article.title}</strong>
                <p>{article.description}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

// =====================================
// APP - QUẢN LÝ THEME TOÀN WEBSITE
// =====================================

function App() {
  const [highContrast, setHighContrast] = useState(() => {
    try {
      return localStorage.getItem("nang_theme") === "dark";
    } catch {
      return false;
    }
  });

  // Đồng bộ chế độ sáng/tối trên tất cả trang
  useLayoutEffect(() => {
    const theme = highContrast ? "dark" : "light";

    document.documentElement.dataset.nangTheme = theme;

    try {
      localStorage.setItem("nang_theme", theme);
    } catch {
      // Vẫn sử dụng được state nếu storage bị chặn.
    }
  }, [highContrast]);

  const [fontSize, setFontSize] = useState(() => {
    const saved = Number(
      localStorage.getItem("nang_font_size")
    );

    return saved >= 18 && saved <= 32 ? saved : 22;
  });

  useEffect(() => {
    localStorage.setItem(
      "nang_font_size",
      String(fontSize)
    );

    document.documentElement.style.setProperty(
      "--nang-font-scale",
      String(fontSize / 22)
    );
  }, [fontSize]);

  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={
            <Home
              fontSize={fontSize}
              setFontSize={setFontSize}
              highContrast={highContrast}
              setHighContrast={setHighContrast}
            />
          }
        />

        <Route
          path="/article/:id"
          element={
            <ArticleDetail
              fontSize={fontSize}
              setFontSize={setFontSize}
              highContrast={highContrast}
              setHighContrast={setHighContrast}
            />
          }
        />

        <Route
          path="/saved"
          element={<SavedArticles />}
        />

        <Route
          path="/history"
          element={<HistoryPage />}
        />

        <Route
          path="/stories"
          element={
            <main className="nang-history-page">
              <Link to="/" className="back-link">
                <><Icon name="arrow-left" size={18} /> Quay về trang chủ</>
              </Link>
              <div className="nang-news-heading">
                <h1>Truyện lịch sử</h1>
              </div>
              <p className="nang-history-intro">
                Những câu chuyện và sự kiện lịch sử Việt Nam được biên soạn từ tư liệu của Bảo tàng Lịch sử Quốc gia.
              </p>
              <div className="nang-more-articles">
                {mockArticles.filter((article) => article.category === "Truyện lịch sử").map((article) => (
                  <SmallArticle key={article.id} article={article} />
                ))}
              </div>
            </main>
          }
        />

        <Route
          path="*"
          element={
            <main className="nang-history-page">
              <h1>Không tìm thấy trang</h1>

              <Link to="/">
                <><Icon name="arrow-left" size={18} /> Quay về trang chủ</>
              </Link>
            </main>
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
