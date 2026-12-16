export function spacingCss(
  letterSpacing: number | "normal",
  wordSpacing: number | "normal",
) {
  const applyFontRule = `html, body, * { 
    letter-spacing: ${letterSpacing}em !important;
    word-spacing: ${wordSpacing}em !important; 
  }`;
  return applyFontRule;
}
