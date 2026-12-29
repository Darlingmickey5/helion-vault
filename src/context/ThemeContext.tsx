"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type TerminalTheme = "mono" | "green" | "amber";

interface ThemeContextValue {
  theme: TerminalTheme;
  setTheme: (theme: TerminalTheme) => void;
}

const STORAGE_KEY = "helion_vault_theme_v1";
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<TerminalTheme>("mono");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "mono" || saved === "green" || saved === "amber") {
        setThemeState(saved);
        document.documentElement.setAttribute("data-theme", saved);
        return;
      }
    } catch {
      // Ignore storage errors
    }
    document.documentElement.setAttribute("data-theme", "mono");
  }, []);

  const setTheme = (next: TerminalTheme) => {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
