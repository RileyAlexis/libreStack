export type CustomProseTheme = {
  background: string;
  color: string;
  lightText: string;
  menuBackground: string;
  readerBackground: string;
};

export function themeCss(t: CustomProseTheme) {
  return `
    html, 
    body { 
    background: ${t.background} !important;
    color: ${t.color} !important;
    body *:not(a) { color: inherit !important; }
    `;
}

export function upsertStyle(frame: HTMLIFrameElement, id: string, css: string) {
  const doc = frame.contentDocument;
  if (!doc) return;
  let el = doc.getElementById(id) as HTMLStyleElement | null;
  if (!el) {
    el = doc.createElement("style");
    el.id = id;
    doc.head.appendChild(el);
  }
  el.textContent = css;
}

export const readerThemeMediumLight: CustomProseTheme = {
  background: "#eaeaea",
  color: "black",
  lightText: "#2f2f2f",
  menuBackground: "rgba(176, 176, 176, 0.698)",
  readerBackground: "#eaeaea",
};

export const readerThemeMediumDark: CustomProseTheme = {
  background: "#6d6d6d",
  color: "white",
  lightText: "rgb(206, 206, 206)",
  menuBackground: "rgba(59, 59, 59, 0.607)",
  readerBackground: "#6d6d6d",
};
