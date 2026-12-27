import React from "react";

// Bộ biểu tượng SVG nét thống nhất, thay cho emoji trong giao diện.
const ICONS = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" /></>,
  "map-pin": <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
  moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
  cloud: <path d="M20 16.2A4.8 4.8 0 0 0 18.4 7a6.5 6.5 0 0 0-12.5 1.8A4.7 4.7 0 0 0 6.7 18H18a4.5 4.5 0 0 0 2-1.8Z" />,
  "cloud-sun": <><path d="M12 2v2m-7.1.9 1.4 1.4M2 11h2m13-6 1-1" /><circle cx="12" cy="10" r="3.5" /><path d="M19 18H8a4 4 0 1 1 .6-8A5.8 5.8 0 0 1 19 12.5a3 3 0 0 1 0 5.5Z" /></>,
  "cloud-fog": <><path d="M4 13a4 4 0 0 1 4-4 6 6 0 0 1 11 2" /><path d="M3 17h18M5 21h14" /></>,
  "cloud-rain": <><path d="M20 16.2A4.8 4.8 0 0 0 18.4 7a6.5 6.5 0 0 0-12.5 1.8A4.7 4.7 0 0 0 6.7 18H18" /><path d="m8 20-1 2m6-2-1 2m6-2-1 2" /></>,
  "cloud-lightning": <><path d="M20 15.5A4.5 4.5 0 0 0 18 7a6.5 6.5 0 0 0-12.4 2A4.5 4.5 0 0 0 6.5 18H11" /><path d="m13 16-3 5h4l-1 3 5-7h-4l1-3" /></>,
  calendar: <><rect x="3" y="4.5" width="18" height="17" rx="2" /><path d="M16 2v5M8 2v5M3 10h18" /></>,
  home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1Z" />,
  newspaper: <><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h4" /><path d="M2 7v11a2 2 0 0 0 2 2" /></>,
  "book-open": <><path d="M12 7v14M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13h-5a4 4 0 0 0-4 3 4 4 0 0 0-4-3Z" /></>,
  landmark: <><path d="M3 21h18M4 10h16M5 10v9m4-9v9m6-9v9m4-9v9M2 7l10-5 10 5v3H2Z" /></>,
  heart: <path d="M20.8 8.7c0 5.1-8.8 10.3-8.8 10.3S3.2 13.8 3.2 8.7A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.5Z" />,
  cpu: <><rect x="6" y="6" width="12" height="12" rx="2" /><path d="M9 9h6v6H9zM9 1v5m6-5v5M9 18v5m6-5v5M1 9h5m-5 6h5m12-6h5m-5 6h5" /></>,
  bookmark: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  folder: <path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
  trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" /><path d="M10 11v5m4-5v5" /></>,
  volume: <><path d="M11 5 6 9H3v6h3l5 4V5Zm4 4a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12" /></>,
  play: <path d="m8 5 11 7-11 7V5Z" />,
  pause: <><path d="M8 5h3v14H8zM15 5h3v14h-3z" /></>,
  stop: <rect x="5" y="5" width="14" height="14" rx="2" />,
  "arrow-left": <><path d="m12 19-7-7 7-7M5 12h14" /></>,
  "arrow-right": <><path d="m12 5 7 7-7 7M5 12h14" /></>,
  history: <><path d="M3 12a9 9 0 1 0 9-9 10 10 0 0 0-7 3L3 8" /><path d="M3 3v5h5M12 7v5l4 2" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  x: <><path d="m18 6-12 12M6 6l12 12" /></>
};

export default function Icon({ name, size = 20, strokeWidth = 2, className = "", title, fill = "none" }) {
  const content = ICONS[name] || ICONS.info;
  return (
    <svg
      className={`nang-icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : "true"}
      aria-label={title}
      role={title ? "img" : undefined}
      focusable="false"
    >
      {content}
    </svg>
  );
}
