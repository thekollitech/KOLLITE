"use client";

import * as React from "react";

export type ThemePreference = "light";
export type ResolvedTheme = "light";

const STORAGE_KEY = "kollite-theme";

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (pref: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = React.createContext<ThemeContextValue>({
  preference: "light",
  resolvedTheme: "light",
  setTheme: () => {},
  toggleTheme: () => {}
});

function applyLightTheme() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.add("light");
  root.classList.remove("dark");
  root.dataset.theme = "light";
  try {
    window.localStorage.setItem(STORAGE_KEY, "light");
  } catch {
    // Ignore storage errors
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    applyLightTheme();
  }, []);

  const value = React.useMemo<ThemeContextValue>(
    () => ({
      preference: "light",
      resolvedTheme: "light",
      setTheme: () => applyLightTheme(),
      toggleTheme: () => applyLightTheme()
    }),
    []
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return React.useContext(ThemeContext);
}
