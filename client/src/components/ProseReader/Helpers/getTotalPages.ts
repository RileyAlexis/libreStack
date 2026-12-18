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
// ... existing imports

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
  onDocumentFrame: (iframe: HTMLIFrameElement) => void;
}): {
  promise: Promise<{ totalPages: number; pagesPerItem: number[] }>;
  cancel: () => void;
} {
  const container = document.createElement("div");
  // Improvement: Use 'display: none' or a more explicit hidden state
  // that might be handled differently by browsers.
  Object.assign(container.style, {
    position: "fixed",
    left: "-100000px",
    top: "0",
    width: `${width}px`,
    height: `${height}px`,
    visibility: "hidden",
    pointerEvents: "none",
    display: "block", // Ensure it's not display: none which can sometimes prevent layout logic
  });
  document.body.appendChild(container);

  const reader = createReader({
    ...settings,
    manifest,
    getResource,
    // Potential optimization: limit preloading to a reasonable amount
    // or keep as is if the library requires all items for count.
    numberOfAdjacentSpineItemToPreLoad: manifest.spineItems.length,
  });

  reader.hookManager.register("item.onDocumentLoad", async ({ itemId }) => {
    // Yielding to the scheduler helps prevent UI blocking in Firefox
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
          // Increase debounce for Firefox to allow more time for layout settlement
          // when many items are preloaded.
          debounceTime(500),
          filter(([allDone, state]) => allDone && state.isSettled),
          map(([, state]) => {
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
            if (!cleanedUp) cleanup();
          },
        });

      reader.mount(container);
      // Trigger layout
      reader.viewport.layout();
    },
  );

  return { promise, cancel: cleanup };
}
