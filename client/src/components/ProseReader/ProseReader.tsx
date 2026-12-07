import type { LibreRootState } from "@/types/LibreRootState";
import { api } from "@/utils/api";
import { useRef, useEffect, useState } from "react";
import { useParams } from "react-router";
import { useSelector, useDispatch } from "react-redux";
import type { AppDispatch } from "@/redux/store";

// Actions
import { addReadingProgressSyncStack } from "@/redux/reducers/SyncReducer";
import { updateReadingProgress } from "@/redux/reducers/LibraryReducer";

// Prose
import { createReader } from "@prose-reader/core";
import { Streamer } from "@prose-reader/streamer";
import { createArchiveFromJszip } from "@prose-reader/archive-reader/archives/createArchiveFromJszip";
import { from } from "rxjs";
import { loadAsync } from "jszip";
import { gesturesEnhancer } from "@prose-reader/enhancer-gestures";
import { justificationMap, spreadMap } from "./maps";
import { fontCss } from "./customFonts";
import { spacingCss } from "./spacing";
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
} from "./customThemes";

// Helpers
import { resetStatusBarToDefault } from "./resetStatusBarToDefault";
import { syncStatusBarToTheme } from "./syncStatusBarToTheme";
import { loadBook } from "./loadbook";
import { ptToFontScale } from "./fontPtToScale";

// Components
import { InReaderTopBar } from "../Reader/InReaderTopBar";
import { Button } from "@mui/material";

// import "../Reader/Reader.css";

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
  const [toc, setToc] = useState<NonNullable<Manifest["nav"]>["toc"]>([]);
  const [progress, setProgress] = useState<string>("");
  const [bookInfo, setBookInfo] = useState({
    title: "",
    chapterTitle: "",
    chapterPage: 0,
    chapterPages: 0,
    bookPercent: 0,
  });
  const [isMenuShowing, setIsMenuShowing] = useState(false);
  const readerRef = useRef<ReturnType<typeof createAppReader> | null>(null);
  const readerRootRef = useRef<HTMLDivElement>(null);
  const renderAreaRef = useRef<HTMLDivElement>(null);
  const fontRef = useRef<string | null>(appSettings.readingFont.label);

  const themeRef = useRef<CustomProseTheme>(
    appSettings.readingTheme === "medium-light"
      ? readerThemeMediumLight
      : readerThemeMediumDark,
  );
  const framesRef = useRef(new Set<HTMLIFrameElement>());

  // ! Unused at the moment - only set for InReaderTopBar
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
      setToc(manifest.nav?.toc ?? []);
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
        layoutAutoResize: "container",
        pageHorizontalMargin: localSettings.readingMargins.left * 16,
        pageVerticalMargin: localSettings.readingMargins.top * 16,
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
        upsertStyle(iframe, "custom-fonts", fontCss(fontRef.current));
        upsertStyle(
          iframe,
          "custom-spacing",
          spacingCss(localSettings.letterSpacing, localSettings.wordSpacing),
        );
      }); // ? End Hook manager

      reader.navigation.readingPosition$.subscribe((readingPosition) => {
        console.log("Reading Position");
        console.log(readingPosition);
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

      // ! End Debug

      reader.pagination.state$.subscribe((state) => {
        let chapter = state.begin.chapterInfo;

        console.log("end.absolutePageIndex", state.end.absolutePageIndex);

        while (chapter?.subChapter) chapter = chapter.subChapter;
        setBookInfo({
          title: manifest.title,
          chapterTitle: chapter?.title ?? "",
          chapterPage: (state.begin.pageIndexInSpineItem ?? 0) + 1,
          chapterPages: state.begin.numberOfPagesInSpineItem,
          bookPercent: Math.round(state.percentageEstimateOfBook * 100),
        });
      });

      reader.gestures.gestures$.subscribe((event) => {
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
    console.log(
      "*********************Reader Ref********************************",
    );
    console.log(readerRef.current);
  }, [readerRef.current]);

  useEffect(() => {
    console.log(bookInfo);
  }, [bookInfo]);

  useEffect(() => {
    console.log("*********************TOC********************************");
    console.log(toc);
  }, [toc]);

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
      {isMenuShowing && (
        <div className="inReaderBottomBar">
          <div className="inReaderBottomBarContent">
            {bookInfo.title} - {bookInfo.chapterTitle} - {bookInfo.chapterPage}{" "}
            of {bookInfo.chapterPages}
            <div>
              <ul>
                {toc.map((item) => (
                  <li key={item.path}>
                    <Button
                      variant="outlined"
                      onClick={(e) => {
                        e.preventDefault();
                        readerRef.current?.navigation.goToUrl(
                          `file://${item.href}`,
                        );
                        setIsMenuShowing(false);
                      }}
                    >
                      {item.title}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
    // </div>
  );
};
