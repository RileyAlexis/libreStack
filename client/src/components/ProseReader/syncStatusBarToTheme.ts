import { getReaderBgColor } from "./getReaderBgColor";

export function syncStatusBarToTheme() {
  const bg = getReaderBgColor();

  document.getElementById("theme-color-meta")?.setAttribute("content", bg);
  document.documentElement.style.backgroundColor = bg;
  document.body.style.backgroundColor = bg;
  document.documentElement.style.setProperty("--reader-background", bg);
}
