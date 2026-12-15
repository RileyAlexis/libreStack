export type CustomProseTheme = {
  background: string;
  color: string;
  lightText: string;
  menuBackground: string;
  readerBackground: string;
  link: string;
  borderRingColor: string;
};

export function themeCss(t: CustomProseTheme) {
  return `
    html, 
    body { 
    background: ${t.background} !important;
    color: ${t.color} !important;
    body *:not(a) { color: inherit !important; }
    a, a * { color: ${t.link} !important; }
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
  link: "#0b4fa8",
  borderRingColor: "#776d6d",
};

export const readerThemeMediumDark: CustomProseTheme = {
  background: "#6d6d6d",
  color: "white",
  lightText: "rgb(230, 230, 230)",
  menuBackground: "rgba(59, 59, 59, 0.607)",
  readerBackground: "#6d6d6d",
  link: "#a8c7fa",
  borderRingColor: "#b7abab",
};

export const readerThemeLight: CustomProseTheme = {
  background: "white",
  color: "black",
  lightText: "#161616",
  menuBackground: "rgba(232, 232, 232, 0.607)",
  readerBackground: "#fff",
  link: "#0b57d0",
  borderRingColor: "#828282",
};

export const readerThemeDark: CustomProseTheme = {
  background: "#000",
  color: "#fff",
  lightText: "#d3d3d3",
  menuBackground: "rgba(119, 119, 119, 0.668)",
  readerBackground: "#000",
  link: "#8ab4f8",
  borderRingColor: "#beb9b9",
};

export const readerThemePaper: CustomProseTheme = {
  background: "#f7e6ca",
  color: "black",
  lightText: "#161616",
  menuBackground: "rgba(222, 222, 222, 0.498)",
  readerBackground: "#f7e6ca",
  link: "#0000EE",
  borderRingColor: "#766a5c",
};
