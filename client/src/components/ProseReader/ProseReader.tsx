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

// Themes
import {
  type CustomProseTheme,
  readerThemeMediumDark,
  readerThemeMediumLight,
  readerThemeLight,
  readerThemeDark,
  readerThemePaper,
  themeCss,
  upsertStyle,
} from "./customThemes";

// Helpers
import { resetStatusBarToDefault } from "./resetStatusBarToDefault";
import { syncStatusBarToTheme } from "./syncStatusBarToTheme";
import { loadBook } from "./loadbook";
import { ptToFontScale } from "./fontPtToScale";

// Components
import { InReaderTopBar } from "../Reader/InReaderTopBar";
import { justificationMap, spreadMap } from "./maps";

// import "../Reader/Reader.css";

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
  const fontRef = useRef<string | null>(null);

  const themeRef = useRef<CustomProseTheme>(
    appSettings.readingTheme === "medium-light"
      ? readerThemeMediumLight
      : readerThemeMediumDark,
  );
  const framesRef = useRef(new Set<HTMLIFrameElement>());

  // ! Debug
  const currentCfiRef = useRef<string | null>(null);

  const createAppReader = gesturesEnhancer(createReader);
  type AppReader = ReturnType<typeof createAppReader>;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    let reader: AppReader | null = null;

    async function createStreamer() {
      const streamer = new Streamer({
        getArchive: async () => {
          const epubBlob = await loadBook(id!);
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
      console.log(manifestResponse);
      const manifest = await manifestResponse.json();
      console.log(manifest);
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
        spreadMode: spreadMap[appSettings.spread],
        pageTurnAnimation: "slide",
        lineHeight: localSettings.lineHeight,
        // layoutAutoResize: "container",
        pageHorizontalMargin: localSettings.readingMargins.top * 16,
        pageVerticalMargin: localSettings.readingMargins.left * 16,
        getResource: (item) => {
          return from(streamer.fetchResource({ resourcePath: item.href }));
        },
        fontJustification:
          justificationMap[localSettings.justification] ?? "publisher",
        fontScale: ptToFontScale(localSettings.readingFontSize),
      });

      reader.hookManager.register("item.onDocumentLoad", async ({ itemId }) => {
        const frame = reader!.spineItemsManager
          .get(itemId)
          ?.renderer.getDocumentFrame();
        if (!frame) return;
        const iframe = frame as HTMLIFrameElement;
        framesRef.current.add(iframe);
        upsertStyle(iframe, "custom-theme", themeCss(themeRef.current));
      }); // ? End Hook manager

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

      // ! Debug
      reader.viewport.subscribe((viewport) => {
        console.log("*******************viewport*******************");
        console.log(viewport);
      });

      reader.layoutInfo$.subscribe((layout) => {
        console.log("*******************layout*******************");
        console.log(layout);
      });

      reader.pagination.state$.subscribe((state) => {
        if (!state.isSettled) return;
        console.log("******* State **********");
        console.log(state);
      });

      // ! End Debug

      reader.gestures.gestures$.subscribe((event) => {
        console.log(event);
        const width = renderAreaRef.current!.getBoundingClientRect().width;
        const tapX = event.gestureEvent.center.x;
        const ratio = tapX / width;
        const isCenter = ratio > 0.3 && ratio < 0.7;
        if (event.type === "tap" && isCenter) {
          setIsMenuShowing((prev) => !prev);
        }
      });

      reader.navigation.goToCfi(progress);

      syncStatusBarToTheme(appSettings.readingTheme);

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
    // console.log(readerRef.current?.navigation.getNavigation().anchor?.cfi);
    // console.log(readerRef?.current?.id);
    console.log(readerRef.current);
    readerRef.current?.settings.update({
      fontScale: ptToFontScale(localSettings.readingFontSize),
      lineHeight: localSettings.lineHeight,
      spreadMode: appSettings.spread === "auto" ? "auto" : "never",
      pageVerticalMargin: localSettings.readingMargins.top * 16,
      pageHorizontalMargin: localSettings.readingMargins.left * 16,
      fontJustification:
        justificationMap[localSettings.justification] ?? "publisher",
    });
    console.log(fontRef.current);
    fontRef.current = appSettings.readingFont.value;
    readerRef.current?.viewport.layout();
  }, [
    localSettings.lineHeight,
    localSettings.readingFontSize,
    appSettings.spread,
    appSettings.readingFont,
    localSettings.justification,
    localSettings.readingMargins.top,
    localSettings.readingMargins.left,
  ]);

  useEffect(() => {
    switch (appSettings.readingTheme) {
      case "light":
        themeRef.current = readerThemeLight;
        break;
      case "dark":
        themeRef.current = readerThemeDark;
        break;
      case "medium-light":
        themeRef.current = readerThemeMediumLight;
        break;
      case "medium-dark":
        themeRef.current = readerThemeMediumDark;
        break;
      case "paper":
        themeRef.current = readerThemePaper;
        break;
    }
    framesRef.current.forEach((frame) => {
      if (!frame.contentDocument) return framesRef.current.delete(frame);
      upsertStyle(frame, "custom-theme", themeCss(themeRef.current));
    });
    syncStatusBarToTheme(appSettings.readingTheme);
    return () => {
      resetStatusBarToDefault();
    };
  }, [appSettings.readingTheme, themeRef.current]);

  return (
    <div
      className={`readerOuterWrapper readerTheme-${appSettings.readingTheme}`}
      ref={readerRootRef}
    >
      {isMenuShowing && (
        <div className="inReaderTopbarWrapper">
          <InReaderTopBar currentCfiRef={currentCfiRef} />
        </div>
      )}
      {/* <div
        className="readerTextArea"
        style={{
          // paddingTop: `${localSettings.readingMargins.top}em`,
          // paddingLeft: `${localSettings.readingMargins.left}em`,
          // paddingRight: `${localSettings.readingMargins.right}em`,
          // paddingBottom: `${localSettings.readingMargins.bottom}em`,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
        }}
      > */}
      <div
        id="renderAreaId"
        ref={renderAreaRef}
        style={{
          width: "100%",
          height: "100%",
          // paddingTop: `${localSettings.readingMargins.top}em`,
          // paddingLeft: `${localSettings.readingMargins.left}em`,
          // paddingRight: `${localSettings.readingMargins.right}em`,
          // paddingBottom: `${localSettings.readingMargins.bottom}em`,
        }}
      />
    </div>
    // </div>
  );
};
