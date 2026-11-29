import {
  resolveThemePreference,
  type ThemePreference,
} from "../styles/themes";

export interface ReadingPreferences {
  ruby: boolean;
  translation: boolean;
  large: boolean;
  hoverLookup: boolean;
  theme: ThemePreference;
}

const STORAGE_KEY = "lexfold.preferences.v2";

export const DEFAULT_PREFERENCES: ReadingPreferences = {
  ruby: true,
  translation: true,
  large: false,
  hoverLookup: false,
  theme: "system",
};

export function loadPreferences(): ReadingPreferences {
  const defaults = { ...DEFAULT_PREFERENCES, large: window.matchMedia("(max-width: 639px)").matches };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const saved = JSON.parse(raw) as Partial<ReadingPreferences>;
    return {
      ruby: saved.ruby !== false,
      translation: saved.translation !== false,
      large: typeof saved.large === "boolean" ? saved.large : defaults.large,
      hoverLookup: saved.hoverLookup === true,
      theme: resolveThemePreference(saved.theme),
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(preferences: ReadingPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Ignore storage quota / private mode failures
  }
}
