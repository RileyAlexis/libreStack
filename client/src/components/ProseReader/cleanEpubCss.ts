// Absolute font sizes ignore the parent's size, so they escape prose-reader's fontScale.
// Relative values (em, rem, %, ex, ch, larger, smaller) are left alone.
const ABSOLUTE_FONT_SIZE =
  /^(xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large)$|^-?\d*\.?\d+(px|pt|pc|cm|mm|in|q)$/i;

// A selector whose subject is html, body or :root (e.g. "body", "body.cover", "html body")
const PAGE_ROOT = /^(html|body|:root)([.#:[]|$)/i;

// Block containers a book may wrap the whole chapter in (e.g. <div class="body">)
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

// Duck-typed rather than instanceof: rules from the iframe belong to the
// iframe's window, so instanceof CSSStyleRule would always be false.
// stripMargins is only true for the book's own <link> sheets, so <style>
// elements injected by prose-reader or upsertStyle never lose margins.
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
      }
    }
    if ("cssRules" in rule) {
      stripRules((rule as CSSGroupingRule).cssRules, stripMargins);
    }
    if ("styleSheet" in rule && (rule as CSSImportRule).styleSheet) {
      try {
        stripRules((rule as CSSImportRule).styleSheet!.cssRules, stripMargins);
      } catch {
        // Imported sheet not readable
      }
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
    } catch {
      // Cross-origin sheet, cssRules not readable
    }
  }

  doc.querySelectorAll<HTMLElement>("body [style]").forEach((el) => {
    if (
      ABSOLUTE_FONT_SIZE.test(el.style.getPropertyValue("font-size").trim())
    ) {
      el.style.removeProperty("font-size");
    }
  });

  if (!doc.body) return;

  // Whole-chapter wrappers: walk down from <body> while each level has a
  // single element child that is a block container, and zero its margins.
  let parent: Element = doc.body;
  while (parent.childElementCount === 1) {
    const child = parent.firstElementChild as HTMLElement;
    if (!WRAPPER_TAGS.has(child.localName)) break;
    child.style.setProperty("margin", "0", "important");
    child.style.setProperty("padding", "0", "important");
    parent = child;
  }
}
