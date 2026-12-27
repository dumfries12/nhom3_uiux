import React, { useEffect, useState } from "react";
import originalImages from "../data/originalImages.json";

export default function ArticleImage({
  articleId,
  src,
  alt = "",
  className = "",
  loading = "lazy",
}) {
  // Ảnh SVG dự phòng của dự án
  const fallback = `/images/articles/article-${String(articleId).padStart(2, "0")}.svg`;

  // Lấy ảnh gốc đã tải về từ originalImages.json
  const originalImage = originalImages[String(articleId)] || "";

  // Thứ tự ưu tiên:
  // 1. Ảnh gốc đã tải về máy
  // 2. Ảnh được truyền từ dữ liệu bài báo
  // 3. Ảnh SVG dự phòng
  const imageCandidates = [
    ...new Set(
      [originalImage, src, fallback].filter(Boolean)
    ),
  ];

  const [imageIndex, setImageIndex] = useState(0);

  // Đặt lại ảnh đầu tiên khi chuyển sang bài báo khác
  useEffect(() => {
    setImageIndex(0);
  }, [articleId, src]);

  const currentImage =
    imageCandidates[
      Math.min(imageIndex, imageCandidates.length - 1)
    ] || fallback;

  return (
    <img
      src={currentImage}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        setImageIndex((current) =>
          Math.min(current + 1, imageCandidates.length - 1)
        );
      }}
    />
  );
}