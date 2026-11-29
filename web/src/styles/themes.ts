export type ReadingThemeId = "paper" | "mist" | "ink" | "umber";
export type ThemePreference = "system" | ReadingThemeId;

export interface ReadingTheme {
  id: ReadingThemeId;
  name: string;
  scheme: "light" | "dark";
  description: string;
  colors: {
    canvas: string;
    surface: string;
    surfaceHover: string;
    surfaceSubtle: string;
    headerBg: string;
    text: string;
    secondary: string;
    muted: string;
    border: string;
    borderStrong: string;
    navigationAccent: string;
    accent: string;
    accentSoft: string;
    accentText: string;
    grammar: string;
    grammarBg: string;
    grammarBorder: string;
    word: string;
    wordBg: string;
    wordLine: string;
    ruby: string;
    mark: string;
    markBg: string;
    code: string;
    codeBg: string;
    success: string;
    successBg: string;
    warning: string;
    warningBg: string;
    error: string;
    errorBg: string;
    shadowSm: string;
    shadowLg: string;
    overlay: string;
    ink: string;
    onInk: string;
  };
}

export const DEFAULT_LIGHT_THEME: ReadingThemeId = "mist";
export const DEFAULT_DARK_THEME: ReadingThemeId = "ink";

export const READING_THEMES: readonly ReadingTheme[] = [
  {
    id: "paper",
    name: "米纸",
    scheme: "light",
    description: "温润书卷感，适合长时阅读",
    colors: {
      canvas: "#efe4cd",
      surface: "#fff6df",
      surfaceHover: "#ecdec1",
      surfaceSubtle: "#faefd7",
      headerBg: "#fff6df",
      text: "#292720",
      secondary: "#4b443a",
      muted: "#625748",
      border: "#d0bd97",
      borderStrong: "#746653",
      navigationAccent: "#805034",
      accent: "#714027",
      accentSoft: "#f5d7b6",
      accentText: "#fbf6ea",
      grammar: "#623582",
      grammarBg: "#ecdaf5",
      grammarBorder: "#756199",
      word: "#145541",
      wordBg: "#bcd9c5",
      wordLine: "#145541",
      ruby: "#8a401d",
      mark: "#604000",
      markBg: "#ffdf85",
      code: "#303b50",
      codeBg: "#dce2e9",
      success: "#285138",
      successBg: "#dce9dc",
      warning: "#6c4518",
      warningBg: "#f0e3cc",
      error: "#842f3c",
      errorBg: "#f1dfdf",
      shadowSm: "0 1px 2px rgb(28 27 24 / 4%)",
      shadowLg: "0 3px 12px rgb(49 41 29 / 9%)",
      overlay: "rgb(49 41 29 / 34%)",
      ink: "#403930",
      onInk: "#fbf6ea",
    },
  },
  {
    id: "mist",
    name: "雾灰",
    scheme: "light",
    description: "清爽中性白，极简利落",
    colors: {
      canvas: "#e9eef2",
      surface: "#f8fafc",
      surfaceHover: "#dee6ed",
      surfaceSubtle: "#f1f5f8",
      headerBg: "#f8fafc",
      text: "#242923",
      secondary: "#3c4941",
      muted: "#505c53",
      border: "#bdcbd4",
      borderStrong: "#66746b",
      navigationAccent: "#405f57",
      accent: "#194c96",
      accentSoft: "#cddffe",
      accentText: "#f7f9f7",
      grammar: "#633198",
      grammarBg: "#ecdcff",
      grammarBorder: "#635491",
      word: "#005842",
      wordBg: "#b9dcca",
      wordLine: "#005842",
      ruby: "#005778",
      mark: "#624100",
      markBg: "#ffe19a",
      code: "#263b4c",
      codeBg: "#dce4e9",
      success: "#20543b",
      successBg: "#deece3",
      warning: "#684418",
      warningBg: "#f0e8d7",
      error: "#842f3c",
      errorBg: "#f3e3e5",
      shadowSm: "0 1px 2px rgb(15 23 42 / 4%)",
      shadowLg: "0 3px 12px rgb(28 47 37 / 9%)",
      overlay: "rgb(28 47 37 / 32%)",
      ink: "#2f4035",
      onInk: "#f7f9f7",
    },
  },
  {
    id: "ink",
    name: "深墨",
    scheme: "dark",
    description: "沉静低眩光暗色",
    colors: {
      canvas: "#171a21",
      surface: "#1e232d",
      surfaceHover: "#272e3b",
      surfaceSubtle: "#202632",
      headerBg: "#1e232d",
      text: "#edf0f6",
      secondary: "#c8cfdf",
      muted: "#a5afc3",
      border: "#363e4c",
      borderStrong: "#838fa6",
      navigationAccent: "#a4b8dc",
      accent: "#c4d5fa",
      accentSoft: "#2d3d5a",
      accentText: "#182339",
      grammar: "#c4d5fa",
      grammarBg: "#2d3d5a",
      grammarBorder: "#6688bb",
      word: "#a7e2c6",
      wordBg: "#28463d",
      wordLine: "#a7e2c6",
      ruby: "#8fdefa",
      mark: "#f5cf83",
      markBg: "#433725",
      code: "#edf0f6",
      codeBg: "#272e3b",
      success: "#a4dab7",
      successBg: "#2a4036",
      warning: "#f0cf95",
      warningBg: "#3e3428",
      error: "#f4b2b8",
      errorBg: "#482f3a",
      shadowSm: "0 1px 2px rgb(0 0 0 / 28%)",
      shadowLg: "0 3px 12px rgb(0 0 0 / 24%)",
      overlay: "rgb(8 11 18 / 62%)",
      ink: "#e0e7f6",
      onInk: "#232a37",
    },
  },
  {
    id: "umber",
    name: "暖夜",
    scheme: "dark",
    description: "柔和暖暗调，夜间护眼",
    colors: {
      canvas: "#211e1a",
      surface: "#29241e",
      surfaceHover: "#342e26",
      surfaceSubtle: "#2c2720",
      headerBg: "#29241e",
      text: "#f3ebdf",
      secondary: "#d5cabb",
      muted: "#beb09e",
      border: "#494137",
      borderStrong: "#9b8c79",
      navigationAccent: "#d7b58e",
      accent: "#d1def7",
      accentSoft: "#3d4560",
      accentText: "#29263a",
      grammar: "#d1def7",
      grammarBg: "#3d4560",
      grammarBorder: "#8495bc",
      word: "#bee2b6",
      wordBg: "#354837",
      wordLine: "#bee2b6",
      ruby: "#ffbf88",
      mark: "#f3d0a0",
      markBg: "#4b3b27",
      code: "#f3ebdf",
      codeBg: "#342e26",
      success: "#c2dfbc",
      successBg: "#374738",
      warning: "#efcfa3",
      warningBg: "#493a2a",
      error: "#f5b7ad",
      errorBg: "#4c332f",
      shadowSm: "0 1px 2px rgb(0 0 0 / 30%)",
      shadowLg: "0 3px 12px rgb(0 0 0 / 26%)",
      overlay: "rgb(13 10 7 / 62%)",
      ink: "#ece1d1",
      onInk: "#30281f",
    },
  },
];

export const THEME_MAP = new Map<ReadingThemeId, ReadingTheme>(
  READING_THEMES.map((theme) => [theme.id, theme]),
);

export function resolveThemePreference(value: unknown): ThemePreference {
  if (value === "system") return "system";
  if (value === "light") return DEFAULT_LIGHT_THEME;
  if (value === "dark") return DEFAULT_DARK_THEME;
  if (typeof value === "string" && THEME_MAP.has(value as ReadingThemeId)) {
    return value as ReadingThemeId;
  }
  return "system";
}

function camelToKebab(str: string): string {
  return str.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export function buildThemeCss(): string {
  return READING_THEMES.map((theme) => {
    const vars = Object.entries(theme.colors)
      .map(([k, v]) => `--lf-${camelToKebab(k)}:${v};`)
      .join("");
    return `:root[data-theme="${theme.id}"],[data-theme-preview="${theme.id}"]{color-scheme:${theme.scheme};${vars}}`;
  }).join("\n");
}
