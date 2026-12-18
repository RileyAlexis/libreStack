import { createReader, type Manifest } from "@prose-reader/core";
import {
  combineLatest,
  debounceTime,
  filter,
  map,
  startWith,
  take,
} from "rxjs";

type ReaderOptions = Parameters<typeof createReader>[0];

/**
 * Lays the whole book out in a hidden reader and resolves with its page count.
 * prose-reader only reports an accurate numberOfTotalPages for reflowable books
 * when every spine item is loaded, so this reader preloads all of them.
 */
export function getTotalPages({
  manifest,
  getResource,
  settings,
  width,
  height,
  onDocumentFrame,
}: {
  manifest: Manifest;
  getResource: ReaderOptions["getResource"];
  settings: Omit<
    ReaderOptions,
    "manifest" | "getResource" | "target" | "numberOfAdjacentSpineItemToPreLoad"
  >;
  width: number;
  height: number;
  // Apply the same injected CSS (fonts, spacing) as the visible reader
  onDocumentFrame: (iframe: HTMLIFrameElement) => void;
}): {
  promise: Promise<{ totalPages: number; pagesPerItem: number[] }>;
  cancel: () => void;
} {
  const container = document.createElement("div");
  Object.assign(container.style, {
    position: "fixed",
    left: "-100000px",
    top: "0",
    width: `${width}px`,
    height: `${height}px`,
    visibility: "hidden",
    pointerEvents: "none",
  });
  document.body.appendChild(container);

  const reader = createReader({
    ...settings,
    manifest,
    getResource,
    numberOfAdjacentSpineItemToPreLoad: manifest.spineItems.length,
  });

  reader.hookManager.register("item.onDocumentLoad", async ({ itemId }) => {
    await (globalThis.scheduler?.yield?.() ??
      new Promise((r) => setTimeout(r, 0)));
    const frame = reader.spineItemsManager
      .get(itemId)
      ?.renderer.getDocumentFrame();
    if (frame) onDocumentFrame(frame as HTMLIFrameElement);
  });

  const allItemsLaidOut$ = reader.spineItemsObserver.itemStateChange$.pipe(
    startWith(null),
    map(() =>
      reader.spineItemsManager.items.every(
        (item) =>
          (item.value.isReady || item.value.loadStatus === "error") &&
          !item.value.isDirty,
      ),
    ),
  );

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    reader.destroy();
    container.remove();
  };

  const promise = new Promise<{ totalPages: number; pagesPerItem: number[] }>(
    (resolve, reject) => {
      combineLatest([allItemsLaidOut$, reader.pagination.state$])
        .pipe(
          // Wait for the last relayout to finish before reading the total
          debounceTime(300),
          filter(([allDone, state]) => allDone && state.isSettled),
          map(([, state]) => {
            // Page count of each spine item, indexed by spine item index
            const pagesPerItem = reader.spineItemsManager.items.map(() => 0);
            for (const page of reader.spine.pages.value.pages) {
              pagesPerItem[page.itemIndex] += 1;
            }
            return { totalPages: state.numberOfTotalPages, pagesPerItem };
          }),
          take(1),
        )
        .subscribe({
          next: (result) => {
            cleanup();
            resolve(result);
          },
          error: (err) => {
            cleanup();
            reject(err);
          },
          complete: () => {
            // Completes without a value if cancelled/destroyed first
            if (!cleanedUp) cleanup();
          },
        });

      reader.mount(container);
      reader.viewport.layout();
    },
  );

  return { promise, cancel: cleanup };
}
