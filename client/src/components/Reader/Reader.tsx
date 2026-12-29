import { useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { api } from "../../utils/api";
import Epub, { Book, Rendition, type Location } from "@likecoin/epub-ts";
import type { LibreRootState } from "@/types/LibreRootState";
import type { AppSettings } from "@/types/AppSettings";
import type { AppDispatch } from "@/redux/store";
import type { AuthStatus } from "@/types/AuthType";

import "./Reader.css";

// Components
import { InReaderTopBar } from "./InReaderTopBar";
import { InReaderBottomBar } from "./InReaderBottomBar";
import { getOfflineEpub } from "@/redux/reducers/DownloadReducer";
import { updateReadingProgress } from "@/redux/reducers/LibraryReducer";
import { useKeepAwake } from "./useKeepAwake";
import type { LocalSettingsType } from "@/types/LocalSettingsType";
import { addReadingProgressSyncStack } from "@/redux/reducers/SyncReducer";

export const Reader: React.FC = () => {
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
  const [isMenuShowing, setIsMenuShowing] = useState(false);
  const [progress, setProgress] = useState<string>("");
  const [bookInstance, setBookInstance] = useState<Book | null>(null);
  const [chapterProgress, setChapterProgress] = useState({ page: 0, total: 0 });
  const [bookProgress, setBookProgress] = useState({ page: 0, total: 0 });
  const [activityKey, setActivityKey] = useState(0);

  const currentCfiRef = useRef<string | null>(null);
  const suppressNextRelocateRef = useRef(false);
  const settingsDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const renderAreaRef = useRef<HTMLDivElement>(null);
  const readerRootRef = useRef<HTMLDivElement>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const suppressReadingLocationUpdateRef = useRef(false);
  const suppressResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const appSettingsRef = useRef<AppSettings>(appSettings);
  const localSettingsRef = useRef<LocalSettingsType>(localSettings);
  const authStatusRef = useRef<AuthStatus>(authStatus);

  useKeepAwake(localSettings.keepAwake, activityKey);

  useEffect(() => {
    appSettingsRef.current = appSettings;
  }, [appSettings]);

  useEffect(() => {
    localSettingsRef.current = localSettings;
  }, [localSettings]);

  useEffect(() => {
    authStatusRef.current = authStatus;
  }, [authStatus]);

  const ANIMATION_MS = 200;
  const isAnimatingRef = useRef(false);

  const animatedNav = (dir: "next" | "prev") => {
    const el = renderAreaRef.current;
    const rendition = renditionRef.current;
    if (!el || !rendition || isAnimatingRef.current) return;

    isAnimatingRef.current = true;
    el.classList.add(dir === "next" ? "turn-next-out" : "turn-prev-out");

    setTimeout(() => {
      dir === "next" ? rendition.next() : rendition.prev();

      el.classList.remove("turn-next-out", "turn-prev-out");
      el.classList.add(dir === "next" ? "turn-next-in" : "turn-prev-in");

      setTimeout(() => {
        el.classList.remove("turn-next-in", "turn-prev-in");
        isAnimatingRef.current = false;
      }, ANIMATION_MS);
    }, ANIMATION_MS);
  };

  // Reading Progress Updating *****************************
  const updateLocation = (cfiLocation: Location) => {
    const percentComplete =
      cfiLocation.start.percentage !== undefined
        ? (cfiLocation.start.percentage * 100).toFixed(0)
        : 0;

    if (authStatusRef.current === "offline") {
      dispatch(
        addReadingProgressSyncStack({
          bookId: parseInt(id!),
          cfiLocation: cfiLocation.start.cfi,
          percentComplete: Number(percentComplete),
          isComplete: false,
          lastRead: new Date().toISOString(),
        }),
      );
    }

    dispatch(
      updateReadingProgress({
        bookId: parseInt(id!),
        cfiLocation: cfiLocation.start.cfi,
        percentComplete: Number(percentComplete),
      }),
    );
  };

  const beginSuppressReadingLocationUpdate = () => {
    suppressReadingLocationUpdateRef.current = true;
    if (suppressResetTimeoutRef.current)
      clearTimeout(suppressResetTimeoutRef.current);
    suppressResetTimeoutRef.current = setTimeout(() => {
      suppressReadingLocationUpdateRef.current = false;
    }, 300);
  };

  // Applied and reRenders changes to use settings
  const applyReaderSettings = (
    rendition: Rendition,
    settings: AppSettings,
    localSettings: LocalSettingsType,
  ) => {
    rendition.themes.fontSize(`${localSettings?.readingFontSize}pt`);
    rendition.themes.font(settings.readingFont.value);
    rendition.themes.select(`readerTheme-${settings.readingTheme}`);
    rendition.themes.override(
      "line-height",
      `${localSettings.lineHeight}`,
      true,
    );

    if (localSettings.justification === "full") {
      rendition.themes.override("text-align", "justify", true);
      rendition.themes.override("hyphens", "auto");
    } else if (localSettings.justification === "left") {
      rendition.themes.override("text-align", "left", true);
    } else if (localSettings.justification === "right") {
      rendition.themes.override("text-align", "right", true);
    }

    rendition.themes.override(
      "word-spacing",
      localSettings.wordSpacing === "normal"
        ? localSettings.wordSpacing
        : `${localSettings.wordSpacing}em`,
    );
    rendition.themes.override("text-justify", "auto");

    rendition.themes.override(
      "letter-spacing",
      localSettings.letterSpacing === "normal"
        ? localSettings.letterSpacing
        : `${localSettings.letterSpacing}em`,
    );

    rendition.spread(settings.spread);
  };

  useEffect(() => {
    if (!renditionRef.current) return;

    if (settingsDebounceRef.current) clearTimeout(settingsDebounceRef.current);

    settingsDebounceRef.current = setTimeout(() => {
      const cfi = currentCfiRef.current;
      applyReaderSettings(
        renditionRef.current!,
        appSettingsRef.current,
        localSettingsRef.current,
      );
      renditionRef.current!.resize();
      if (cfi) {
        suppressNextRelocateRef.current = true;
        renditionRef.current!.display(cfi);
      }
    }, 250);

    return () => {
      if (settingsDebounceRef.current)
        clearTimeout(settingsDebounceRef.current);
    };
  }, [
    localSettings.readingFontSize,
    appSettings.readingFont,
    appSettings.readingTheme,
    localSettings.lineHeight,
    appSettings.spread,
    localSettings.readingMargins,
    localSettings.justification,
    localSettings.letterSpacing,
    localSettings.wordSpacing,
  ]);

  function getReaderBgColor(): string {
    const el =
      document.querySelector(".readerOuterWrapper") ?? document.documentElement;
    return getComputedStyle(el).getPropertyValue("--reader-background").trim();
  }

  function syncStatusBarToTheme() {
    const bg = getReaderBgColor();

    document.getElementById("theme-color-meta")?.setAttribute("content", bg);
    document.documentElement.style.backgroundColor = bg;
    document.body.style.backgroundColor = bg;
    document.documentElement.style.setProperty("--reader-background", bg);
  }

  function resetStatusBarToDefault() {
    const APP_DEFAULT_BG = getComputedStyle(
      document.documentElement,
    ).getPropertyValue("--background");
    document
      .getElementById("theme-color-meta")
      ?.setAttribute("content", APP_DEFAULT_BG);
    document.documentElement.style.backgroundColor = APP_DEFAULT_BG;
    document.body.style.backgroundColor = APP_DEFAULT_BG;
    document.documentElement.style.removeProperty("--reader-background");
  }

  useEffect(() => {
    syncStatusBarToTheme();
    return () => {
      resetStatusBarToDefault();
    };
  }, [appSettings.readingTheme]);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    let createdBook: Book | null = null;

    async function loadBook() {
      try {
        const [arrayBuffer, progressResponse] = await Promise.all([
          getOfflineEpub(String(id)).then(
            async (buf) =>
              buf ??
              (
                await api.get(`/Book/downloadBookEntry?id=${id}`, {
                  responseType: "arraybuffer",
                })
              ).data,
          ),
          api
            .get(`/ReadingProgress/readingProgress?bookId=${id}`)
            .catch(() => null),
        ]);

        if (!arrayBuffer)
          throw new Error(`No book data available for id ${id}`);
        if (cancelled) return;
        setProgress(
          progressResponse?.data?.value?.cfiLocation ?? storedCfiLocation,
        );

        createdBook = Epub(arrayBuffer);
        setBookInstance(createdBook);
      } catch (error) {
        if (!cancelled) console.error(error);
      }
    }

    loadBook();

    return () => {
      cancelled = true;
      createdBook?.destroy();
    };
  }, [id]);

  useEffect(() => {
    if (!bookInstance) return;

    let isCancelled = false;

    const generateLocations = async () => {
      try {
        await bookInstance.opened;
        await bookInstance.locations.generate(1600);
        if (isCancelled) return;

        setBookProgress((prev) => ({
          ...prev,
          total: bookInstance.locations.total ?? 0,
        }));
      } catch (error) {
        console.error("Error generating book locations:", error);
      }
    };

    generateLocations();

    return () => {
      isCancelled = true;
    };
  }, [bookInstance]);

  useEffect(() => {
    if (!bookInstance || !renderAreaRef.current) return;
    let destroyed = false;

    const rendition = bookInstance.renderTo(renderAreaRef.current, {
      width: "100%",
      height: "100%",
      allowScriptedContent: true,
      spread: appSettings.spread,
    });

    rendition.themes.registerUrl(
      "readerTheme-dark",
      "/EpubThemes/ReaderThemes.css",
    );
    rendition.themes.registerUrl(
      "readerTheme-light",
      "/EpubThemes/ReaderThemes.css",
    );
    rendition.themes.registerUrl(
      "readerTheme-paper",
      "/EpubThemes/ReaderThemes.css",
    );
    rendition.themes.registerUrl(
      "readerTheme-medium-dark",
      "/EpubThemes/ReaderThemes.css",
    );
    rendition.themes.registerUrl(
      "readerTheme-medium-light",
      "/EpubThemes/ReaderThemes.css",
    );

    applyReaderSettings(
      rendition,
      appSettingsRef.current,
      localSettingsRef.current,
    );

    rendition.display(progress ?? undefined).then(() => {
      if (destroyed) {
        rendition.destroy();
      }
    });

    rendition.on("relocated", (location) => {
      setActivityKey((k) => k + 1);
      if (suppressReadingLocationUpdateRef.current) {
        if (suppressResetTimeoutRef.current)
          clearTimeout(suppressResetTimeoutRef.current);
        suppressResetTimeoutRef.current = setTimeout(() => {
          suppressReadingLocationUpdateRef.current = false;
        }, 300);
      } else {
        currentCfiRef.current = location.start.cfi;
        updateLocation(location);
      }

      setChapterProgress({
        page: location.start.displayed.page,
        total: location.start.displayed.total,
      });

      if (bookInstance.locations.total) {
        const globalLocation = bookInstance.locations.locationFromCfi(
          location.start.cfi,
        );
        const currentPage = Math.max(1, globalLocation as number);
        setBookProgress((prev) => ({
          ...prev,
          page: currentPage,
          total: bookInstance.locations.total ?? prev.total,
        }));
      }
    });

    rendition.hooks.content.register((contents: any) => {
      const doc = contents.document;
      if (!doc) return;

      // Avoid adding duplicate handlers when content is re-mounted
      if ((doc as any).__libreListenersAdded) return;
      (doc as any).__libreListenersAdded = true;

      const STRIP_PROPS = [
        "font-size",
        "font-family",
        "line-height",
        "letter-spacing",
        "word-spacing",
        "text-justify",
      ];

      // Only removes text-align when it's justify, so centered/right-aligned text is kept
      const stripJustify = (style: CSSStyleDeclaration) => {
        if (
          style.getPropertyValue("text-align").trim().toLowerCase() ===
          "justify"
        ) {
          style.removeProperty("text-align");
        }
      };

      const stripFontProps = (rules: CSSRuleList) => {
        Array.from(rules).forEach((rule: any) => {
          if (rule.style) {
            STRIP_PROPS.forEach((p) => rule.style.removeProperty(p));
            stripJustify(rule.style);
          }
          if (rule.cssRules) stripFontProps(rule.cssRules);
        });
      };

      Array.from(doc.styleSheets).forEach((sheet: any) => {
        try {
          stripFontProps(sheet.cssRules);
        } catch {
          // unreadable sheet; ignore
        }
      });

      doc.querySelectorAll("[style]").forEach((el: HTMLElement) => {
        if (el === doc.body || el === doc.documentElement) return;
        STRIP_PROPS.forEach((p) => el.style.removeProperty(p));
        stripJustify(el.style);
      });

      // legacy <font face="..." size="..."> tags
      doc.querySelectorAll("font").forEach((el: HTMLElement) => {
        el.removeAttribute("face");
        el.removeAttribute("size");
      });

      // legacy align="justify" attribute
      doc.querySelectorAll('[align="justify" i]').forEach((el: HTMLElement) => {
        el.removeAttribute("align");
      });

      // Add stylesheet rules (existing behavior)
      contents.addStylesheetRules({
        body: {
          "line-height": `${localSettingsRef.current.lineHeight} !important`,
        },
      });

      const clickHandler = (ev: any) => {
        setActivityKey((k) => k + 1);
        try {
          const isTouch = ev.type && String(ev.type).startsWith("touch");
          const screenX = isTouch
            ? (ev.changedTouches?.[0]?.screenX ?? ev.touches?.[0]?.screenX ?? 0)
            : (ev.screenX ?? 0);
          const screenY = isTouch
            ? (ev.changedTouches?.[0]?.screenY ?? ev.touches?.[0]?.screenY ?? 0)
            : (ev.screenY ?? 0);

          // De-duplicate synthetic events: many browsers fire touch -> mouse/click.
          try {
            const last = (doc as any).__libreLastHandledEvent as
              | { time: number; type: string; x: number; y: number }
              | undefined;
            const now = Date.now();
            const curType = String(ev.type || "");
            if (last && now - last.time < 700 && last.type !== curType) {
              const dx = Math.abs((last.x || 0) - screenX);
              const dy = Math.abs((last.y || 0) - screenY);
              if (dx < 12 && dy < 12) return; // duplicate — ignore
            }
            (doc as any).__libreLastHandledEvent = {
              time: now,
              type: curType,
              x: screenX,
              y: screenY,
            };
          } catch (err) {
            // ignore de-dupe failures
          }

          // Swipe handling (touch only): forward swipe advances, anything else that moved is not a tap
          if (ev.type === "touchend") {
            const s = (doc as any).__libreTouch as
              | { x: number; y: number; moved: boolean }
              | undefined;
            (doc as any).__libreTouch = undefined;
            if (s?.moved) return; // was a swipe/drag, not a tap
          }

          const rect = renderAreaRef.current?.getBoundingClientRect();

          if (!rect) return;
          const containerScreenLeft = window.screenX + rect.left;
          const relativeX = screenX - containerScreenLeft;
          const width = rect.width;

          const leftBoundary = width * 0.2;
          const rightBoundary = width * 0.8;

          const now = Date.now();
          const lastNav = (doc as any).__libreLastNav as
            | { time: number; dir: "next" | "prev" }
            | undefined;
          const performNav = (dir: "next" | "prev") => {
            if (lastNav && now - lastNav.time < 500 && lastNav.dir === dir)
              return;
            try {
              if (dir === "next") animatedNav("next");
              else animatedNav("prev");
            } catch (_) {}
            (doc as any).__libreLastNav = { time: now, dir };
          };

          if (relativeX < leftBoundary) performNav("prev");
          else if (relativeX > rightBoundary) performNav("next");
          else setIsMenuShowing((p) => !p);
        } catch (e) {}
      };

      const touchStartHandler = (ev: TouchEvent) => {
        const t = ev.touches[0];
        if (t)
          (doc as any).__libreTouch = {
            x: t.clientX,
            y: t.clientY,
            moved: false,
          };
      };

      const touchMoveHandler = (ev: TouchEvent) => {
        const s = (doc as any).__libreTouch as
          | { x: number; y: number; moved: boolean }
          | undefined;
        const t = ev.touches[0];
        if (!s || !t) return;

        const dx = t.clientX - s.x;
        const dy = t.clientY - s.y;

        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) s.moved = true;

        // Horizontal gesture: keep the browser from scrolling the container
        if (Math.abs(dx) > Math.abs(dy) && ev.cancelable) ev.preventDefault();

        // Forward swipe = right-to-left, fire once per gesture
        if (dx < -50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          (doc as any).__libreTouch = { ...s, x: Infinity, moved: true }; // prevents re-firing
          animatedNav("next");
        }
      };

      try {
        doc.addEventListener("click", clickHandler as EventListener, false);
        doc.addEventListener("touchend", clickHandler as EventListener, false);
        doc.addEventListener("touchstart", touchStartHandler, {
          passive: true,
        });
        doc.addEventListener("keydown", handleKeyDown);
        doc.addEventListener("touchmove", touchMoveHandler, { passive: false });
      } catch (e) {
        // ignore if attaching fails
      }
    });

    renditionRef.current = rendition;

    const handleKeyDown = (e: KeyboardEvent) => {
      setActivityKey((k) => k + 1);
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        animatedNav("prev");
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        animatedNav("next");
      }
      if (e.key === " ") {
        e.preventDefault();
        setIsMenuShowing((prev) => !prev);
      }
    };
  }, [bookInstance]);

  return (
    <div
      className={`readerOuterWrapper readerTheme-${appSettings.readingTheme}`}
      ref={readerRootRef}
    >
      {isMenuShowing && (
        <div className="inReaderTopBarWrapper">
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
        }}
        ref={renderAreaRef}
      ></div>

      {isMenuShowing && (
        <InReaderBottomBar
          title={bookInstance?.package?.metadata.title}
          chapterProgress={chapterProgress}
          bookProgress={bookProgress}
          bookInstance={bookInstance}
          renditionRef={renditionRef}
          beginSuppressReadingLocationUpdate={
            beginSuppressReadingLocationUpdate
          }
        />
      )}
    </div>
  );
};
