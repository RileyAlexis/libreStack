import fontFacesRaw from "./proseReaderFonts.css?raw";

const fontFaces = fontFacesRaw.replace(
  /url\(\s*(\/[^)]+)\)/g,
  (_, path) => `url(${window.location.origin}${path})`,
);

export function fontCss(family: string | null) {
  console.log(family);
  const applyFontRule = family
    ? `\nhtml, body, * { font-family: ${family} !important; }`
    : "";

  const css = fontFaces + applyFontRule;

  //   console.log("Applied Font CSS:", css);
  return css;
}
