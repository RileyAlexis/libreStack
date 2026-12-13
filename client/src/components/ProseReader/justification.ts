export function justificationCss(justify: "left" | "full" | "right") {
  const setting =
    justify === "left" ? "left" : justify === "right" ? "right" : "justify";
  const applyJustifyRule = `html, body, * { 
    text-align: ${setting} !important;
  }`;
  return applyJustifyRule;
}
