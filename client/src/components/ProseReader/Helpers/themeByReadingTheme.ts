import {
  type CustomProseTheme,
  readerThemeLight,
  readerThemeDark,
  readerThemeMediumDark,
  readerThemeMediumLight,
  readerThemePaper,
} from "./customThemes";
import type { ReadingThemeType } from "@/types/AppSettings";

export const themeByReadingTheme: Record<ReadingThemeType, CustomProseTheme> = {
  light: readerThemeLight,
  dark: readerThemeDark,
  paper: readerThemePaper,
  "medium-dark": readerThemeMediumDark,
  "medium-light": readerThemeMediumLight,
};
