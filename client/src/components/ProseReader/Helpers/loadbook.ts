import { api } from "@/utils/api";
import { getOfflineEpub } from "@/redux/reducers/DownloadReducer";

export async function loadBook(id: string) {
  try {
    const buffer = await getOfflineEpub(String(id)).then(
      async (buf) =>
        buf ??
        (
          await api.get(`/Book/downloadBookEntry?id=${id}`, {
            timeout: 5000,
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
