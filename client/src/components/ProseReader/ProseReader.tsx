import type { LibreRootState } from "@/types/LibreRootState";
import { api } from "@/utils/api";
import { useRef, useEffect, useState } from "react";
import { useParams } from "react-router";
import { useSelector } from "react-redux";

// Prose
import { createReader } from "@prose-reader/core";
import { Streamer } from "@prose-reader/streamer";
import { createArchiveFromJszip } from "@prose-reader/archive-reader/archives/createArchiveFromJszip";
import { from, map } from "rxjs";
import { loadAsync } from "jszip";
import { gesturesEnhancer } from "@prose-reader/enhancer-gestures";

// Helpers
import { resetStatusBarToDefault } from "./resetStatusBarToDefault";
import { syncStatusBarToTheme } from "./syncStatusBarToTheme";

import { getOfflineEpub } from "@/redux/reducers/DownloadReducer";
import { InReaderTopBar } from "../Reader/InReaderTopBar";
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

      // Fetch progress separately here to ensure it's available before reader creation
      const progressResponse = await api
        .get(`/ReadingProgress/readingProgress?bookId=${id}`)
        .catch(() => null);

      const currentProgress =
        progressResponse?.data.value.cfiLocation ?? storedCfiLocation;
      setProgress(currentProgress);

      reader = createAppReader({
        manifest,
        theme: "bright",
        target: { type: "cfi", value: currentProgress },
        pageTurnMode: "controlled",
        spreadMode: "auto",
        pageTurnAnimation: "slide",
        getResource: (item) => {
          return from(streamer.fetchResource({ resourcePath: item.href }));
        },
        fontJustification:
          localSettings.justification === "full" ? "justify" : "publisher",
      });

      // reader.navigation.readingPosition$.subscribe((readingPosition) => {
      //   console.log(readingPosition);
      // });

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
    console.log("progress useEffect", progress);
  }, [progress]);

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
    >
      {isMenuShowing && (
        <div className="inReaderTopbarWrapper">
          <InReaderTopBar currentCfiRef={currentCfiRef} />
        </div>
      )}
      <div
        className="readerTextArea"
        id="renderAreaId"
        style={{
          paddingTop: `${localSettings.readingMargins.top}em`,
          paddingLeft: `${localSettings.readingMargins.left}em`,
          paddingRight: `${localSettings.readingMargins.right}em`,
          paddingBottom: `${localSettings.readingMargins.bottom + 3}em`,
        }}
        ref={renderAreaRef}
      ></div>
      {/* <Button onClick={() => readerRef.current?.navigation.turnLeft()}>
        Previous
      </Button>
      <Button
        onClick={() => {
          readerRef.current?.navigation.turnRight();
        }}
      >
        Next
      </Button> */}
    </div>
  );
};
