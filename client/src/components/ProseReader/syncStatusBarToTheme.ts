import type { ReadingThemeType } from "@/types/AppSettings";
import {
  readerThemeMediumDark,
  readerThemeMediumLight,
  readerThemeDark,
  readerThemeLight,
  readerThemePaper,
} from "./customThemes";

export function syncStatusBarToTheme(readingTheme: ReadingThemeType) {
  let bg;
  switch (readingTheme) {
    case "light":
      bg = readerThemeLight.background;
      break;
    case "dark":
      bg = readerThemeDark.background;
      break;
    case "paper":
      bg = readerThemePaper.background;
      break;
    case "medium-dark":
      bg = readerThemeMediumDark.background;
      break;
    case "medium-light":
      bg = readerThemeMediumLight.background;
      break;
    default:
      bg = "white";
  }

  document.getElementById("theme-color-meta")?.setAttribute("content", bg);
  document.documentElement.style.backgroundColor = bg;
  document.body.style.backgroundColor = bg;
  document.documentElement.style.setProperty("--reader-background", bg);
}
