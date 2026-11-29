import { useEffect } from "react";
import type { ReadingPreferences } from "../lib/preferences";
import {
  buildThemeCss,
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  type ReadingThemeId,
} from "../styles/themes";
import { useMediaQuery } from "./useMediaQuery";

let themeStyleInjected = false;

function ensureThemeStyles(): void {
  if (themeStyleInjected || typeof document === "undefined") return;
  const style = document.createElement("style");
  style.id = "lexfold-theme-tokens";
  style.textContent = buildThemeCss();
  document.head.appendChild(style);
  themeStyleInjected = true;
}

export function useSyncReadingTheme(
  preferences: ReadingPreferences,
): ReadingThemeId {
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const resolvedTheme: ReadingThemeId =
    preferences.theme === "system"
      ? systemDark
        ? DEFAULT_DARK_THEME
        : DEFAULT_LIGHT_THEME
      : preferences.theme;

  useEffect(() => {
    ensureThemeStyles();
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.rubyHidden = preferences.ruby ? "false" : "true";
    root.dataset.translationHidden = preferences.translation ? "false" : "true";
    root.dataset.large = preferences.large ? "true" : "false";
  }, [
    resolvedTheme,
    preferences.ruby,
    preferences.translation,
    preferences.large,
  ]);

  return resolvedTheme;
}
