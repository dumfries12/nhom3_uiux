
import { useLayoutEffect, useRef } from "react";
import "./BrandIcon.css";

export default function BrandIcon({ dark }) {
  const sunRef = useRef(null);
  const moonRef = useRef(null);
  const previousDark = useRef(Boolean(dark));

  useLayoutEffect(() => {
    const isDark = Boolean(dark);

    if (previousDark.current === isDark) return;

    previousDark.current = isDark;

    // Tôn trọng cài đặt hạn chế chuyển động
    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      return;
    }

    const options = {
      duration: 500,
      easing: "ease-in-out"
    };

    const enter = [
      {
        transform: "translateY(110%)",
        opacity: 0
      },
      {
        transform: "translateY(0)",
        opacity: 1
      }
    ];

    const exit = [
      {
        transform: "translateY(0)",
        opacity: 1
      },
      {
        transform: "translateY(110%)",
        opacity: 0
      }
    ];

    const sunAnimation = sunRef.current.animate(
      isDark ? exit : enter,
      options
    );

    const moonAnimation = moonRef.current.animate(
      isDark ? enter : exit,
      options
    );

    return () => {
      sunAnimation.cancel();
      moonAnimation.cancel();
    };
  }, [dark]);

  function layerStyle(visible, color) {
    return {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      color: color,
      opacity: visible ? 1 : 0,
      transform: visible
        ? "translateY(0)"
        : "translateY(110%)",
      transition: "none",
      pointerEvents: "none"
    };
  }

  return (
    <span
      className="nang-brand-symbol"
      aria-hidden="true"
      style={{
        position: "relative",
        display: "inline-block",
        width: "clamp(45px, 5vw, 74px)",
        height: "clamp(45px, 5vw, 74px)",
        overflow: "hidden",
        flexShrink: 0
      }}
    >
      {/* MẶT TRỜI */}
      <svg
        ref={sunRef}
        viewBox="0 0 64 64"
        style={layerStyle(!dark, "#F28A13")}
      >
        <circle
          cx="32"
          cy="32"
          r="17"
          fill="currentColor"
        />

        <path
          d="M32 2v8m0 44v8
             M2 32h8m44 0h8
             M11 11l6 6m30 30 6 6
             M11 53l6-6m30-30 6-6"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>

      {/* MẶT TRĂNG */}
      <svg
        ref={moonRef}
        viewBox="0 0 64 64"
        style={layerStyle(dark, "#FFE176")}
      >
        <path
          fill="currentColor"
          d="M39 4a28 28 0 1 0 21 40A27 27 0 0 1 39 4Z"
        />

        <path
          fill="currentColor"
          d="m51 7 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"
        />
      </svg>
    </span>
  );
}
