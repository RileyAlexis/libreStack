import { loadBook } from "./loadbook";
import { loadAsync } from "jszip";
import { createArchiveFromJszip } from "@prose-reader/archive-reader/archives/createArchiveFromJszip";
import { Streamer } from "@prose-reader/streamer";

export async function createStreamer(
  id: string | undefined,
): Promise<Streamer> {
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
