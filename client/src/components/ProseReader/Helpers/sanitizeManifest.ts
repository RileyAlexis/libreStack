import type { Manifest } from "@prose-reader/core";

const PAGE_TYPE = /^(image\/|application\/xhtml\+xml|text\/html)/i;
const PAGE_EXT = /\.(xhtml|html?|svg|jpe?g|png|gif|webp|avif)$/i;

export function sanitizeManifest(manifest: Manifest): Manifest {
  if (!Array.isArray(manifest?.spineItems)) {
    throw new Error("Manifest has no page list");
  }

  const spineItems = manifest.spineItems.filter(
    (item) =>
      typeof item?.href === "string" &&
      !item.href.includes("__MACOSX") &&
      (PAGE_TYPE.test(item.mediaType ?? "") || PAGE_EXT.test(item.href)),
  );

  if (spineItems.length === 0) {
    throw new Error("Book has no readable pages");
  }

  return { ...manifest, spineItems };
}
