import type { LibreRootState } from "@/types/LibreRootState";
import { api } from "@/utils/api";
import { useRef, useEffect, useState } from "react";
import { useParams } from "react-router";
import { useSelector } from "react-redux";

// Prose
import { createReader } from "@prose-reader/core";
import { Streamer } from "@prose-reader/streamer";
import { createArchiveFromJszip } from "@prose-reader/archive-reader/archives/createArchiveFromJszip";
import { from } from "rxjs";
import { loadAsync } from "jszip";
import { gesturesEnhancer } from "@prose-reader/enhancer-gestures";

// Helpers
import { resetStatusBarToDefault } from "./resetStatusBarToDefault";
import { syncStatusBarToTheme } from "./syncStatusBarToTheme";

import { getOfflineEpub } from "@/redux/reducers/DownloadReducer";
import { InReaderTopBar } from "../Reader/InReaderTopBar";

import "../Reader/Reader.css";
import {
  type CustomProseTheme,
  readerThemeMediumDark,
  readerThemeMediumLight,
  themeCss,
  upsertStyle,
} from "./customThemes";

export const ProseReader: React.FC = () => {
  const { id } = useParams();
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const storedCfiLocation = useSelector(
    (state: LibreRootState) =>
      state.library.books.find((book) => book.id === Number(id))
        ?.readingProgress?.cfiLocation ?? "",
  );
  const [progress, setProgress] = useState<string>("");
  const [isMenuShowing, setIsMenuShowing] = useState(false);
  const readerRef = useRef<ReturnType<typeof createAppReader> | null>(null);
  const readerRootRef = useRef<HTMLDivElement>(null);
  const renderAreaRef = useRef<HTMLDivElement>(null);

  const themeRef = useRef<CustomProseTheme>(readerThemeMediumDark);
  const framesRef = useRef(new Set<HTMLIFrameElement>());

  // ! Debug
  const currentCfiRef = useRef<string | null>(null);

  const createAppReader = gesturesEnhancer(createReader);
  type AppReader = ReturnType<typeof createAppReader>;

  async function loadBook() {
    try {
      const buffer = await getOfflineEpub(String(id)).then(
        async (buf) =>
          buf ??
          (
            await api.get(`/Book/downloadBookEntry?id=${id}`, {
              responseType: "arraybuffer",
            })
          ).data,
      );

      if (!buffer) throw new Error(`No book data available for id ${id}`);
      return new Blob([buffer]);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    let reader: AppReader | null = null;

    async function createStreamer() {
      const streamer = new Streamer({
        getArchive: async () => {
          const epubBlob = await loadBook();
          const epubJszip = await loadAsync(epubBlob);
          const archive = await createArchiveFromJszip(epubJszip);
          return archive;
        },
        cleanArchiveAfter: 5 * 60 * 1000,
      });
      return streamer;
    }

    async function run() {
      const streamer = await createStreamer();
      const manifestResponse = await streamer.fetchManifest();
      const manifest = await manifestResponse.json();
      if (cancelled) return;
      let currentProgress: string = "";

      await api
        .get(`/ReadingProgress/readingProgress?bookId=${id}`)
        .then((response) => {
          currentProgress =
            response.data.value.cfiLocation ?? storedCfiLocation;
          setProgress(currentProgress);
        })
        .catch(() => null);

      reader = createAppReader({
        manifest,
        theme: "bright",
        target: currentProgress
          ? { type: "cfi", value: currentProgress }
          : undefined,
        pageTurnMode: "controlled",
        spreadMode: "auto",
        pageTurnAnimation: "slide",
        // pageHorizontalMargin: localSettings.readingMargins.left,
        pageVerticalMargin: 30,
        getResource: (item) => {
          return from(streamer.fetchResource({ resourcePath: item.href }));
        },
        fontJustification:
          localSettings.justification === "full" ? "justify" : "publisher",
        fontScale: 1.5,
      });

      reader.hookManager.register("item.onDocumentLoad", async ({ itemId }) => {
        const frame = reader!.spineItemsManager
          .get(itemId)
          ?.renderer.getDocumentFrame();
        if (!frame) return;
        framesRef.current.add(frame as HTMLIFrameElement);
        upsertStyle(
          frame as HTMLIFrameElement,
          "custom-theme",
          themeCss(themeRef.current),
        );
      });

      reader.navigation.readingPosition$.subscribe((readingPosition) => {
        console.log(readingPosition);
      });

      reader.spineItemsObserver.itemLoadStatusChange$.subscribe(
        ({ item, loadStatus }) => {
          if (loadStatus === "error")
            console.warn(
              `${item.item.href} failed to load`,
              item.value.loadError,
            );
        },
      );

      reader.pagination.state$.subscribe((state) => {
        if (!state.isSettled) return;
        console.log("******* State **********");
        console.log(state);
      });

      reader.gestures.gestures$.subscribe((event) => {
        console.log(event);
        const width = renderAreaRef.current!.getBoundingClientRect().width;
        const tapX = event.gestureEvent.center.x;
        const ratio = tapX / width;
        const isCenter = ratio > 0.3 && ratio < 0.7;
        if (event.type === "tap" && isCenter) {
          console.log("center tap");

          setIsMenuShowing((prev) => !prev);
        }
      });
      console.log(progress);
      reader.navigation.goToCfi(progress);

      syncStatusBarToTheme();

      readerRef.current = reader;
      reader.mount(document.getElementById("renderAreaId")!);

      reader.viewport.layout();
    }

    run();

    return () => {
      cancelled = true;
      reader?.destroy();
      if (readerRef.current === reader) readerRef.current = null;
    };
  }, [id]);

  // ! Debug Stuff
  useEffect(() => {
    console.log(localSettings);
  }, [localSettings]);

  // ! End debug stuff

  useEffect(() => {
    syncStatusBarToTheme();
    return () => {
      resetStatusBarToDefault();
    };
  }, [appSettings.readingTheme]);

  useEffect(() => {
    console.log(readerRef.current?.navigation.getNavigation().anchor?.cfi);
    console.log(readerRef?.current?.id);

    readerRef.current?.viewport.layout();
  }, [readerRef.current]);

  return (
    <div
      className={`readerOuterWrapper readerTheme-${appSettings.readingTheme}`}
      ref={readerRootRef}
      style={{ background: readerThemeMediumDark.background }}
    >
      {isMenuShowing && (
        <div className="inReaderTopbarWrapper">
          <InReaderTopBar currentCfiRef={currentCfiRef} />
        </div>
      )}
      <div
        className="readerTextArea"
        style={{
          paddingTop: `${localSettings.readingMargins.top}em`,
          paddingLeft: `${localSettings.readingMargins.left}em`,
          paddingRight: `${localSettings.readingMargins.right}em`,
          paddingBottom: `${localSettings.readingMargins.bottom}em`,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
        }}
      >
        <div
          id="renderAreaId"
          ref={renderAreaRef}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
    </div>
  );
};
