export function getReaderBgColor(): string {
  const el =
    document.querySelector(".readerOuterWrapper") ?? document.documentElement;
  return getComputedStyle(el).getPropertyValue("--reader-background").trim();
}
