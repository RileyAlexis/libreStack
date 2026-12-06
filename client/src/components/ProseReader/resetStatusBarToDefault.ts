export function resetStatusBarToDefault() {
  const APP_DEFAULT_BG = getComputedStyle(
    document.documentElement,
  ).getPropertyValue("--background");
  document
    .getElementById("theme-color-meta")
    ?.setAttribute("content", APP_DEFAULT_BG);
  document.documentElement.style.backgroundColor = APP_DEFAULT_BG;
  document.body.style.backgroundColor = APP_DEFAULT_BG;
  document.documentElement.style.removeProperty("--reader-background");
}
