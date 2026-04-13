"use client";

import { useEffect, useState } from "react";

const THEME_STORAGE_KEY = "alg_theme";

function resolvePreferredTheme() {
  if (typeof window === "undefined") {
    return "light";
  }

  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (storedTheme === "light" || storedTheme === "dark") {
    return storedTheme;
  }

  return "light";
}

function applyTheme(theme) {
  if (typeof document === "undefined") {
    return;
  }

  const mappedTheme = theme === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", mappedTheme);
}

export default function ThemeToggle({ className = "" }) {
  const [theme, setTheme] = useState("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const preferredTheme = resolvePreferredTheme();
    setTheme(preferredTheme);
    applyTheme(preferredTheme);
    setReady(true);
  }, []);

  const handleToggle = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    applyTheme(nextTheme);
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  };

  return (
    <button
      type="button"
      className={`theme-toggle ${className} ${theme === "dark" ? "theme-toggle--state-dark" : "theme-toggle--state-light"}`.trim()}
      onClick={handleToggle}
      aria-label={ready ? `Switch to ${theme === "dark" ? "light" : "dark"} mode` : "Switch theme"}
      title={ready ? `Switch to ${theme === "dark" ? "light" : "dark"} mode` : "Switch theme"}
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {theme === "dark" ? "D" : "L"}
      </span>
      <span className="theme-toggle-label">{theme === "dark" ? "Dark" : "Light"}</span>
    </button>
  );
}
