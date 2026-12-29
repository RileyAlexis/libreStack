import type { LibreRootState } from "@/types/LibreRootState";
import { api } from "@/utils/api";
import { useRef, useEffect, useState } from "react";
import { useParams } from "react-router";
import { useSelector, useDispatch } from "react-redux";
import type { AppDispatch } from "@/redux/store";

// Actions
import { addReadingProgressSyncStack } from "@/redux/reducers/SyncReducer";
import { updateReadingProgress } from "@/redux/reducers/LibraryReducer";
import { setTotalPages } from "@/redux/reducers/LocalSettingsReducer";
import {
  closeBookmarkDrawer,
  closeReaderLayoutDrawer,
  closeTocDrawer,
} from "@/redux/reducers/ReaderUiDrawers";

// Prose
import { createReader } from "@prose-reader/core";
import { Streamer } from "@prose-reader/streamer";
import { from } from "rxjs";
import { gesturesEnhancer } from "@prose-reader/enhancer-gestures";
import { justificationMap, spreadMap } from "./Helpers/maps";
import { fontCss } from "./Helpers/customFonts";
import { spacingCss } from "./Helpers/spacing";
import type { Manifest } from "@prose-reader/core";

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
} from "./Helpers/customThemes";

// Helpers
import { resetStatusBarToDefault } from "./Helpers/resetStatusBarToDefault";
import { syncStatusBarToTheme } from "./Helpers/syncStatusBarToTheme";
import { ptToFontScale } from "./Helpers/fontPtToScale";
import { getTotalPages } from "./Helpers/getTotalPages";
import { computeCurrentPage } from "./Helpers/computeCurrentPage";
import { useKeepAwake } from "../Reader/useKeepAwake";
import { createStreamer } from "./Helpers/createStreamer";
import { cleanEpubCss } from "./Helpers/cleanEpubCss";
import { justificationCss } from "./Helpers/justification";
import { sanitizeManifest } from "./Helpers/sanitizeManifest";
import { themeByReadingTheme } from "./Helpers/themeByReadingTheme";

// Components
import { InReaderBottomBarProse } from "./InReaderBottomBarProse";
import { InReaderTopBarProse } from "./InReaderTopBarProse";

const createAppReader = gesturesEnhancer(createReader);
export type AppReader = ReturnType<typeof createAppReader>;

export const ProseReader: React.FC = () => {
  const { id } = useParams();
  const dispatch = useDispatch<AppDispatch>();
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const authStatus = useSelector(
    (state: LibreRootState) => state.auth.authStatus,
  );
  const storedCfiLocation = useSelector(
    (state: LibreRootState) =>
      state.library.books.find((book) => book.id === Number(id))
        ?.readingProgress?.cfiLocation ?? "",
  );
  const book = useSelector((state: LibreRootState) =>
    state.library.books.find((book) => book.id === Number(id)),
  );

  const totalPages = useSelector((state: LibreRootState) =>
    state.localSettings.totalPages.find((item) => item.bookId === Number(id)),
  );

  // Book Data
  const [pagesPerItem, setPagesPerItem] = useState<number[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const lastBeginRef = useRef<{
    spineItemIndex?: number;
    pageIndexInSpineItem?: number;
  }>({});
  const [bookSource, setBookSource] = useState<{
    manifest: Manifest;
    streamer: Streamer;
  } | null>(null);
  const [progress, setProgress] = useState<string>("");
  const [toc, setToc] = useState<NonNullable<Manifest["nav"]>["toc"]>([]);
  const [bookInfo, setBookInfo] = useState({
    title: "",
    chapterTitle: "",
    chapterPage: 0,
    chapterPages: 0,
    bookPercent: 0,
  });
  // End Book Data

  const [isMenuShowing, setIsMenuShowing] = useState(false);
  const [isCalculatingTotalPages, setIsCalculatingTotalPages] = useState(false);
  const [activityKey, setActivityKey] = useState(0);
  const [suppressPageCalc, setSuppressPageCalc] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const supressReadingProgress = useRef(true);

  // UseRefs
  const readerRef = useRef<ReturnType<typeof createAppReader> | null>(null);
  const readerRootRef = useRef<HTMLDivElement>(null);
  const renderAreaRef = useRef<HTMLDivElement>(null);
  const fontRef = useRef<string | null>(appSettings.readingFont.label);
  const pagesPerItemRef = useRef<number[]>([]);
  const themeRef = useRef<CustomProseTheme>(
    appSettings.readingTheme === "medium-light"
      ? readerThemeMediumLight
      : readerThemeMediumDark,
  );
  const theme = themeByReadingTheme[appSettings.readingTheme];
  const framesRef = useRef(new Set<HTMLIFrameElement>());
  // End UseRefs

  useKeepAwake(localSettings.keepAwake, activityKey);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    let reader: AppReader | null = null;

    async function run() {
      const streamer = await createStreamer(id);
      const manifestResponse = await streamer.fetchManifest();
      if (!manifestResponse.ok) {
        throw new Error(`Manifest request failed (${manifestResponse.status})`);
      }
      const manifest = sanitizeManifest(await manifestResponse.json());

      manifest.spineItems = manifest.spineItems.filter(
        (item: Manifest["spineItems"][number]) =>
          !/\.(bin|json|txt)$/i.test(item.href),
      );

      if (cancelled) return;
      setToc(manifest.nav?.toc ?? []);
      let currentProgress: string = "";

      if (authStatus === "authenticated") {
        await api
          .get(`/ReadingProgress/readingProgress?bookId=${id}`, {
            timeout: 4000,
          })
          .then((response) => {
            currentProgress =
              response.data.value.cfiLocation ?? storedCfiLocation;
            setProgress(currentProgress);
          })
          .catch(() => {
            if (storedCfiLocation) setProgress(storedCfiLocation);
          });
      } else {
        if (storedCfiLocation) setProgress(storedCfiLocation);
      }

      reader = createAppReader({
        manifest,
        // theme: "night",
        target: currentProgress
          ? { type: "cfi", value: currentProgress }
          : { type: "cfi", value: storedCfiLocation },
        pageTurnMode: "controlled",
        spreadMode: spreadMap[appSettings.spread],
        pageTurnAnimation: "slide",
        lineHeight: localSettings.lineHeight,
        numberOfAdjacentSpineItemToPreLoad: 1,
        layoutAutoResize: false,
        pageHorizontalMargin: localSettings.readingMarginsProse.horizontal * 16,
        pageVerticalMargin: localSettings.readingMarginsProse.vertical * 16,
        getResource: (item) => {
          return from(streamer.fetchResource({ resourcePath: item.href }));
        },
        fontJustification:
          justificationMap[localSettings.justification] ?? "publisher",
        fontScale: ptToFontScale(localSettings.readingFontSize),
        fontWeight: 400,
      });

      reader.hookManager.register("item.onDocumentLoad", async ({ itemId }) => {
        const frame = reader!.spineItemsManager
          .get(itemId)
          ?.renderer.getDocumentFrame();
        if (!frame) return;
        const iframe = frame as HTMLIFrameElement;
        framesRef.current.add(iframe);
        upsertStyle(iframe, "custom-theme", themeCss(themeRef.current));
        upsertStyle(iframe, "custom-fonts", fontCss(fontRef.current));
        upsertStyle(
          iframe,
          "custom-spacing",
          spacingCss(localSettings.letterSpacing, localSettings.wordSpacing),
        );
        upsertStyle(
          iframe,
          "custom-justification",
          justificationCss(localSettings.justification),
        );
        framesRef.current.add(iframe);
        cleanEpubCss(iframe);
        upsertStyle(iframe, "custom-theme", themeCss(themeRef.current));
      }); // ? End Hook manager

      // Updating reading Progress
      reader.navigation.readingPosition$.subscribe((readingPosition) => {
        if (supressReadingProgress.current) return;
        setActivityKey((k) => k + 1);
        setProgress(readingPosition.cfi);
        dispatch(closeTocDrawer());
        dispatch(closeBookmarkDrawer());
        dispatch(closeReaderLayoutDrawer());
        if (authStatus === "offline") {
          dispatch(
            addReadingProgressSyncStack({
              bookId: parseInt(id!),
              cfiLocation: readingPosition.cfi,
              percentComplete: Number(
                Math.round(readingPosition.percentageEstimateOfBook * 100),
              ),
              isComplete: false,
              lastRead: new Date(),
            }),
          );
        } else {
          dispatch(
            updateReadingProgress({
              bookId: parseInt(id!),
              cfiLocation: readingPosition.cfi,
              percentComplete: Number(
                Math.round(readingPosition.percentageEstimateOfBook * 100),
              ),
            }),
          );
        }
      });

      // reader.spineItemsObserver.itemStateChange$.subscribe(() => {});

      reader.pagination.state$.subscribe((state) => {
        let chapter = state.begin.chapterInfo;
        lastBeginRef.current = {
          spineItemIndex: state.begin.spineItemIndex,
          pageIndexInSpineItem: state.begin.pageIndexInSpineItem,
        };
        setCurrentPage(
          computeCurrentPage(lastBeginRef.current, pagesPerItemRef.current),
        );
        while (chapter?.subChapter) chapter = chapter.subChapter;
        setBookInfo({
          title: manifest.title,
          chapterTitle: chapter?.title ?? "",
          chapterPage: (state.begin.pageIndexInSpineItem ?? 0) + 1,
          chapterPages: state.begin.numberOfPagesInSpineItem,
          bookPercent: Math.round(state.percentageEstimateOfBook * 100),
        });
      });

      // Zoom state and finger position as of the previous pinch event
      let pinchAnchor = { scale: 1, x: 0, y: 0, centerX: 0, centerY: 0 };

      // Tap and Gesture controls for page turns
      reader.gestures.gestures$.subscribe((event) => {
        if (event.type === "pinch") {
          const { type, center } = event.gestureEvent;
          const rect = renderAreaRef.current!.getBoundingClientRect();
          const centerX = center.x - rect.left;
          const centerY = center.y - rect.top;
          const { isZooming, currentScale } = reader!.zoom.state;

          if (type === "pinchMove" && isZooming) {
            const ratio = currentScale / pinchAnchor.scale;
            reader!.zoom.move(
              {
                x: centerX - (pinchAnchor.centerX - pinchAnchor.x) * ratio,
                y: centerY - (pinchAnchor.centerY - pinchAnchor.y) * ratio,
              },
              { constrain: "within-viewport" },
            );
          }

          const { x, y } = isZooming
            ? reader!.zoom.state.currentPosition
            : { x: 0, y: 0 };
          pinchAnchor = {
            scale: isZooming ? currentScale : 1,
            x,
            y,
            centerX,
            centerY,
          };
          return;
        }

        const width = renderAreaRef.current!.getBoundingClientRect().width;
        const tapX = event.gestureEvent.center.x;
        const ratio = tapX / width;
        const isCenter = ratio > 0.3 && ratio < 0.7;
        // Center Tap
        if (event.type === "tap" && isCenter) {
          setActivityKey((k) => k + 1);
          setIsMenuShowing((prev) => !prev);
          dispatch(closeTocDrawer());
          dispatch(closeBookmarkDrawer());
        }
        if (event.type === "swipe" || (event.type === "tap" && !isCenter)) {
          supressReadingProgress.current = false;
        }
      });

      reader.navigation.goToCfi(progress);
      syncStatusBarToTheme(appSettings.readingTheme);
      readerRef.current = reader;
      reader.mount(document.getElementById("renderAreaId")!);
      reader.viewport.layout();
      setBookSource({ manifest, streamer });
    }

    setLoadError(null);
    run().catch((error) => {
      console.error("Failed to open book", error);
      if (!cancelled) {
        setLoadError(
          error instanceof Error ? error.message : "Failed to open book",
        );
      }
    });

    return () => {
      cancelled = true;
      reader?.destroy();
      if (readerRef.current === reader) readerRef.current = null;
    };
  }, [id]);

  // Layout adjustment useEffects
  useEffect(() => {
    readerRef.current?.settings.update({
      fontScale: ptToFontScale(localSettings.readingFontSize),
      lineHeight: localSettings.lineHeight,
      spreadMode: appSettings.spread === "auto" ? "auto" : "never",
      pageVerticalMargin: localSettings.readingMarginsProse.vertical * 16,
      pageHorizontalMargin: localSettings.readingMarginsProse.horizontal * 16,
      fontJustification:
        justificationMap[localSettings.justification] ?? "publisher",
    });
    fontRef.current = appSettings.readingFont.value;
    readerRef.current?.viewport.layout();
  }, [
    localSettings.lineHeight,
    localSettings.readingFontSize,
    appSettings.spread,
    appSettings.readingFont,
    localSettings.justification,
    localSettings.readingMarginsProse.vertical,
    localSettings.readingMarginsProse.horizontal,
  ]);

  // Theme adjustment useEffect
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
      upsertStyle(frame, "custom-fonts", fontCss(fontRef.current));
      upsertStyle(
        frame,
        "custom-spacing",
        spacingCss(localSettings.letterSpacing, localSettings.wordSpacing),
      );
    });
    syncStatusBarToTheme(appSettings.readingTheme);
    return () => {
      resetStatusBarToDefault();
    };
  }, [
    appSettings.readingTheme,
    themeRef.current,
    appSettings.readingFont,
    localSettings.letterSpacing,
    localSettings.wordSpacing,
  ]);

  // Calculate Total Pages useEffect
  useEffect(() => {
    if (suppressPageCalc) return;
    if (!bookSource || !renderAreaRef.current) return;
    setIsCalculatingTotalPages(true);
    const { width, height } = renderAreaRef.current.getBoundingClientRect();
    const layoutKey = JSON.stringify([
      Math.round(width),
      Math.round(height),
      appSettings.spread,
      appSettings.readingFont.value,
      localSettings.lineHeight,
      localSettings.readingFontSize,
      localSettings.justification,
      localSettings.readingMarginsProse.vertical,
      localSettings.readingMarginsProse.horizontal,
      localSettings.letterSpacing,
      localSettings.wordSpacing,
    ]);

    if (
      totalPages?.layoutKey === layoutKey &&
      totalPages.pagesPerItem?.length
    ) {
      setPagesPerItem(totalPages.pagesPerItem);
      setIsCalculatingTotalPages(false);
      return;
    }
    const { promise, cancel } = getTotalPages({
      manifest: bookSource.manifest,
      getResource: (item) => {
        return from(
          bookSource.streamer.fetchResource({ resourcePath: item.href }),
        );
      },
      settings: {
        // theme: "bright",
        pageTurnMode: "controlled",
        pageTurnAnimation: "none",
        spreadMode: spreadMap[appSettings.spread],
        lineHeight: localSettings.lineHeight,
        pageHorizontalMargin: localSettings.readingMarginsProse.horizontal * 16,
        pageVerticalMargin: localSettings.readingMarginsProse.vertical * 16,
        fontJustification:
          justificationMap[localSettings.justification] ?? "publisher",
        fontScale: ptToFontScale(localSettings.readingFontSize),
      },
      width,
      height,
      onDocumentFrame: (iframe) => {
        cleanEpubCss(iframe);
        upsertStyle(iframe, "custom-fonts", fontCss(fontRef.current));
        upsertStyle(
          iframe,
          "custom-spacing",
          spacingCss(localSettings.letterSpacing, localSettings.wordSpacing),
        );
      },
    });
    promise
      .then(({ totalPages, pagesPerItem }) => {
        dispatch(
          setTotalPages({
            bookId: Number(id),
            totalPages,
            pagesPerItem,
            layoutKey,
          }),
        );
        setPagesPerItem(pagesPerItem);
      })
      .catch(() => null)
      .finally(() => {
        setIsCalculatingTotalPages(false);
      });
    return cancel;
  }, [
    bookSource,
    localSettings.lineHeight,
    localSettings.readingFontSize,
    appSettings.spread,
    appSettings.readingFont,
    localSettings.justification,
    localSettings.readingMarginsProse.vertical,
    localSettings.readingMarginsProse.horizontal,
    localSettings.letterSpacing,
    localSettings.wordSpacing,
    suppressPageCalc,
  ]);

  useEffect(() => {
    pagesPerItemRef.current = pagesPerItem;
    setCurrentPage(computeCurrentPage(lastBeginRef.current, pagesPerItem));
  }, [pagesPerItem]);

  // End Page calculation useEffects

  return (
    <div className="readerOuterWrapper" ref={readerRootRef}>
      {loadError && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            color: "red",
          }}
        >
          {loadError}
        </div>
      )}
      <InReaderTopBarProse
        bookInfo={bookInfo}
        progress={progress}
        setSuppresPageCalc={setSuppressPageCalc}
        isMenuShowing={isMenuShowing}
      />

      <div
        id="renderAreaId"
        ref={renderAreaRef}
        style={
          {
            width: "100%",
            height: "100%",
            background: themeRef.current.background,
            "--loading-bg": theme.background,
            "--loading-text": theme.color,
          } as React.CSSProperties
        }
      />

      <InReaderBottomBarProse
        bookInfo={bookInfo}
        toc={toc}
        readerRef={readerRef}
        book={book}
        currentPage={currentPage}
        totalPages={totalPages?.totalPages}
        isCalculatingTotalPages={isCalculatingTotalPages}
        isMenuShowing={isMenuShowing}
      />
    </div>
  );
};
