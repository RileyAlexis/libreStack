const ABSOLUTE_FONT_SIZE =
  /^(xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large)$|^-?\d*\.?\d+(px|pt|pc|cm|mm|in|q)$/i;

const PAGE_ROOT = /^(html|body|:root)([.#:[]|$)/i;

const WRAPPER_TAGS = new Set(["div", "section", "article", "main"]);

function subjectOf(selector: string) {
  const parts = selector.trim().split(/\s*[>+~]\s*|\s+/);
  return parts[parts.length - 1];
}

function targetsPageRoot(selectorText: string) {
  return selectorText
    .split(",")
    .every((selector) => PAGE_ROOT.test(subjectOf(selector)));
}

function stripRules(rules: CSSRuleList, stripMargins: boolean) {
  for (const rule of Array.from(rules)) {
    if ("style" in rule) {
      const style = (rule as CSSStyleRule).style;
      if (ABSOLUTE_FONT_SIZE.test(style.getPropertyValue("font-size").trim())) {
        style.removeProperty("font-size");
      }
      if (
        stripMargins &&
        "selectorText" in rule &&
        targetsPageRoot((rule as CSSStyleRule).selectorText)
      ) {
        style.removeProperty("margin");
        style.removeProperty("padding");
        style.removeProperty("font-weight");
        style.removeProperty("text-align");
        style.removeProperty("text-justify");
        style.removeProperty("line-height");
      }
    }
    if ("cssRules" in rule) {
      stripRules((rule as CSSGroupingRule).cssRules, stripMargins);
    }
    if ("styleSheet" in rule && (rule as CSSImportRule).styleSheet) {
      try {
        stripRules((rule as CSSImportRule).styleSheet!.cssRules, stripMargins);
      } catch {}
    }
  }
}

export function cleanEpubCss(iframe: HTMLIFrameElement) {
  const doc = iframe.contentDocument;
  if (!doc) return;

  for (const sheet of Array.from(doc.styleSheets)) {
    const isBookSheet = sheet.ownerNode?.nodeName.toLowerCase() === "link";
    try {
      stripRules(sheet.cssRules, isBookSheet);
    } catch {}
  }

  doc.querySelectorAll<HTMLElement>("body [style]").forEach((el) => {
    if (
      ABSOLUTE_FONT_SIZE.test(el.style.getPropertyValue("font-size").trim())
    ) {
      el.style.removeProperty("font-size");
    }
  });

  if (!doc.body) return;

  doc.body.style.removeProperty("font-weight");
  doc.body.style.removeProperty("text-justify");
  doc.body.style.removeProperty("text-align");
  doc.body.style.removeProperty("line-height");

  let parent: Element = doc.body;
  while (parent.childElementCount === 1) {
    const child = parent.firstElementChild as HTMLElement;
    if (!WRAPPER_TAGS.has(child.localName)) break;
    child.style.setProperty("margin", "0", "important");
    child.style.setProperty("padding", "0", "important");
    child.style.removeProperty("font-weight");
    child.style.removeProperty("line-height");
    child.style.removeProperty("text-justify");
    parent = child;
  }
}
