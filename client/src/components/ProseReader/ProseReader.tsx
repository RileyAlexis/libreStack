import type { LibreRootState } from "@/types/LibreRootState";
import { api } from "@/utils/api";
import { useRef, useEffect, useState } from "react";
import { useParams } from "react-router";
import { useSelector } from "react-redux";

import { Button } from "@mui/material";

// Prose
import { createReader } from "@prose-reader/core";
import { Streamer } from "@prose-reader/streamer";
import { createArchiveFromJszip } from "@prose-reader/archive-reader/archives/createArchiveFromJszip";
import { from } from "rxjs";
import { loadAsync } from "jszip";
import { gesturesEnhancer } from "@prose-reader/enhancer-gestures";

import { getOfflineEpub } from "@/redux/reducers/DownloadReducer";
export const ProseReader: React.FC = () => {
  const { id } = useParams();
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const [progress, setProgress] = useState<string>("");
  const readerRef = useRef<ReturnType<typeof createReader> | null>(null);
  const readerRootRef = useRef<HTMLDivElement>(null);
  const renderAreaRef = useRef<HTMLDivElement>(null);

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

      if (!arrayBuffer) throw new Error(`No book data available for id ${id}`);

      return new Blob([arrayBuffer]);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    let reader: ReturnType<typeof createReader> | null = null;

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
      const createAppReader = gesturesEnhancer(createReader);

      reader = createAppReader({
        manifest,
        pageTurnMode: "controlled",
        spreadMode: "auto",

        getResource: (item) => {
          return from(streamer.fetchResource({ resourcePath: item.href }));
        },
      });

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

  useEffect(() => {
    console.log(readerRef.current?.navigation.getNavigation());
    console.log(readerRef?.current?.id);
    readerRef.current?.viewport.layout();
  }, [readerRef.current]);

  return (
    <div
      className={`readerOuterWrapper readerTheme-${appSettings.readingTheme}`}
      ref={readerRootRef}
    >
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
