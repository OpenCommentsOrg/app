"use client";

import { useEffect } from "react";

type Theme = "light" | "dark";

const themeKey = "independent-comments-theme";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

function preferredTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(themeKey);
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeToggle() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const syncWithSystem = () => {
      try {
        if (window.localStorage.getItem(themeKey)) return;
      } catch {}
      const nextTheme: Theme = media.matches ? "dark" : "light";
      applyTheme(nextTheme);
    };

    media.addEventListener("change", syncWithSystem);

    return () => media.removeEventListener("change", syncWithSystem);
  }, []);

  const toggleTheme = () => {
    const currentTheme = document.documentElement.dataset.theme ?? preferredTheme();
    const nextTheme: Theme = currentTheme === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(themeKey, nextTheme);
    } catch {}
    applyTheme(nextTheme);
  };

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label="Toggle color theme"
      title="Toggle color theme"
    >
      <svg className="theme-icon theme-icon-sun" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="3.5" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
      <svg className="theme-icon theme-icon-moon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.4 15.3A8.5 8.5 0 0 1 8.7 3.6 8.5 8.5 0 1 0 20.4 15.3Z" />
      </svg>
    </button>
  );
}
