import {
  createSlice,
  type PayloadAction,
  createAsyncThunk,
} from "@reduxjs/toolkit";
import type { LibraryType } from "../../types/LibraryType";
import { api } from "@/utils/api";
import type { BookmarkType, BookType } from "@/types/BookType";
import type { LibreRootState } from "@/types/LibreRootState";
import type { ComicVineSearchType } from "@/types/ComicVineSearchType";
import type { BookSearchType } from "@/types/BookSearchType";

export const fetchLibraryData = createAsyncThunk(
  "library/fetchLibraryData",
  async (libraryId: number, { rejectWithValue }) => {
    if (libraryId === 0) libraryId = 1;
    try {
      const response = await api.get(
        `/Library/getLibrary?libraryId=${libraryId}`,
        { timeout: 0 },
      );
      const libraries: LibraryType = response.data;
      return libraries;
    } catch (error) {
      console.error(error);
      return rejectWithValue((error as Error).message);
    }
  },
);

export const addBookmark = createAsyncThunk(
  "library/addBookmark",
  async (
    {
      bookId,
      name,
      cfiLocation,
      tempId,
    }: { bookId: number; name: string; cfiLocation: string; tempId?: number },
    { rejectWithValue, getState },
  ) => {
    const state = getState() as LibreRootState;
    try {
      if (state.auth.authStatus !== "offline") {
        const response = await api.post(
          `Bookmark/createBookmark?bookId=${bookId}`,
          { name, cfiLocation },
        );
        return { bookId, bookmark: response.data as BookmarkType };
      }
      return {
        bookId,
        bookmark: {
          id: tempId ?? -Date.now(),
          name,
          cfiLocation,
        } as BookmarkType,
      };
    } catch (error) {
      console.error(error);
      return rejectWithValue((error as Error).message);
    }
  },
);

export const removeBookmark = createAsyncThunk(
  "library/removeBookmark",
  async (
    { bookId, markId }: { bookId: number; markId: number },
    { rejectWithValue, getState },
  ) => {
    const state = getState() as LibreRootState;
    try {
      if (state.auth.authStatus !== "offline") {
        await api.delete(`Bookmark?id=${markId}`);
      }
      return { bookId, markId };
    } catch (error) {
      console.error(error);
      return rejectWithValue((error as Error).message);
    }
  },
);

export const updateBookmark = createAsyncThunk(
  "library/updateBookmark",
  async (
    { bookId, bookmark }: { bookId: number; bookmark: BookmarkType },
    { rejectWithValue, getState },
  ) => {
    const state = getState() as LibreRootState;
    try {
      if (state.auth.authStatus !== "offline") {
        await api.post("Bookmark/updateBookmark", {
          id: bookmark.id,
          name: bookmark.name,
          cfiLocation: bookmark.cfiLocation,
        });
      }
      return { bookId, bookmark };
    } catch (error) {
      console.error(error);
      return rejectWithValue((error as Error).message);
    }
  },
);

export const updateReadingProgress = createAsyncThunk(
  "library/updateReadingProgress",
  async (
    {
      bookId,
      cfiLocation,
      percentComplete,
    }: { bookId: number; cfiLocation: string; percentComplete: number },
    { rejectWithValue, getState },
  ) => {
    const state = getState() as LibreRootState;
    try {
      if (state.auth.authStatus !== "offline") {
        await api.post("/ReadingProgress/updateProgress", {
          bookId,
          cfiLocation,
          percentComplete,
        });
      }
      return { bookId, cfiLocation, percentComplete };
    } catch (error) {
      console.error(error);
      return rejectWithValue((error as Error).message);
    }
  },
);

export const refreshBookEntry = createAsyncThunk(
  "library/refreshBookEntry",
  async (bookId: number, { rejectWithValue }) => {
    try {
      const response = await api.get(`Book/getBookEntry?id=${bookId}`, {
        timeout: 15000,
      });
      return response.data.value as BookType;
    } catch (error) {
      console.error(error);
      return rejectWithValue((error as Error).message);
    }
  },
);

export const saveBookEntry = createAsyncThunk(
  "library/saveBookEntry",
  async (book: BookType, { dispatch, rejectWithValue }) => {
    const { readingProgress: _readingProgress, ...body } = book;
    try {
      await api.patch("book/updateBookEntry", body);
      return await dispatch(refreshBookEntry(book.id)).unwrap();
    } catch (error) {
      console.error(error);
      return rejectWithValue(
        typeof error === "string" ? error : (error as Error).message,
      );
    }
  },
);

export const markAsComplete = createAsyncThunk(
  "library/markComplete",
  async (
    { bookId, isComplete }: { bookId: number; isComplete: boolean },
    { rejectWithValue },
  ) => {
    try {
      if (isComplete) {
        await api.post(`ReadingProgress/markComplete?bookId=${bookId}`);
      } else {
        await api.post(`ReadingProgress/markNotComplete?bookId=${bookId}`);
      }
      return { bookId, isComplete };
    } catch (error) {
      console.error(error);
      return rejectWithValue(
        (error as any).response?.data?.error ?? (error as Error).message,
      );
    }
  },
);

export const resetReadingProgress = createAsyncThunk(
  "library/resetReadingProgress",
  async ({ bookId }: { bookId: number }, { rejectWithValue }) => {
    try {
      api.post(`ReadingProgress/resetProgress?bookId=${bookId}`);
      return { bookId };
    } catch (error) {
      console.error(error);
      return rejectWithValue(
        typeof error === "string" ? error : (error as Error).message,
      );
    }
  },
);

export const deleteBook = createAsyncThunk(
  "library/deleteBook",
  async (bookId: number, { rejectWithValue }) => {
    try {
      await api.delete(`Book/bookEntry?bookId=${bookId}`);
      return { bookId };
    } catch (error) {
      console.error(error);
      return rejectWithValue(
        (error as any).response?.data?.error ?? (error as Error).message,
      );
    }
  },
);

type FixMisMatch =
  | { comicVineBook: ComicVineSearchType; bookSearch?: never }
  | { bookSearch: BookSearchType; comicVineBook?: never };

export const fixMisMatch = createAsyncThunk(
  "library/fixMisMatch",
  async (arg: FixMisMatch, { rejectWithValue }) => {
    try {
      if (arg.comicVineBook) {
        await api.patch("book/updateBookEntry", {
          id: arg.comicVineBook.bookId,
          title: arg.comicVineBook.title ?? arg.comicVineBook.seriesName,
          publishDate: arg.comicVineBook.publishDate,
          seriesOrder: arg.comicVineBook.seriesOrder,
          description: arg.comicVineBook.description,
          comicVineId: arg.comicVineBook.comicVineId,
          comicVineVolumeId: arg.comicVineBook.comicVineVolumeId,
          comicVineSiteDetailUrl: arg.comicVineBook.comicVineSiteDetailUrl,
          comicVineApiDetailUrl: arg.comicVineBook.comicVineApiDetailUrl,
          comicVineApiVolumeUrl: arg.comicVineBook.comicVineApiVolumeUrl,
          comicVineSiteVolumeUrl: arg.comicVineBook.comicVineSiteVolumeUrl,
          series: arg.comicVineBook.seriesName
            ? { seriesTitle: arg.comicVineBook.seriesName, seriesTotal: 0 }
            : null,
        });
      } else {
        await api.patch("book/updateBookEntry", {
          id: arg.bookSearch.bookId,
          title: arg.bookSearch.title,
          author: arg.bookSearch.author,
          publisher: arg.bookSearch.publisher,
          publishDate: arg.bookSearch.publishDate,
          seriesOrder: arg.bookSearch.seriesOrder,
          openLibraryWorkId: arg.bookSearch.openLibraryWorkId,
          language: arg.bookSearch.language,
          series: arg.bookSearch.seriesName
            ? { seriesTitle: arg.bookSearch.seriesName, seriesTotal: 0 }
            : null,
        });

        await api.get(
          `metadata/queryOpenLibraryData?bookId=${arg.bookSearch.bookId}`,
        );
      }

      const id = arg.comicVineBook
        ? arg.comicVineBook.bookId
        : arg.bookSearch.bookId;
      const response = await api.get(`book/getBookEntry?id=${id}`);
      return response.data.value as BookType;
    } catch (error) {
      console.error(error);
      return rejectWithValue((error as Error).message);
    }
  },
);

export const addToToReadList = createAsyncThunk(
  "library/addToToReadList",
  async (bookId: number, { rejectWithValue }) => {
    try {
      const response = await api.post(
        `collections/AddToToRead?bookId=${bookId}`,
      );
      return { bookId, collection: response.data };
    } catch (error) {
      console.error(error);
      return rejectWithValue((error as Error).message);
    }
  },
);

export const removeFromToReadList = createAsyncThunk(
  "library/removeFromToReadList",
  async (bookId: number, { rejectWithValue }) => {
    try {
      await api.post(`Collections/removeFromToRead?bookId=${bookId}`);
      return { bookId };
    } catch (error) {
      console.error(error);
      return rejectWithValue((error as Error).message);
    }
  },
);

const initialState: LibraryType = {
  id: 1,
  userId: "",
  name: "",
  isUserLibrary: false,
  books: [],
};

const LibrarySlice = createSlice({
  name: "library",
  initialState,
  reducers: {
    setLibrary(_, action: PayloadAction<LibraryType>) {
      return action.payload;
    },
    updateOfflineReadingProgress(
      state,
      action: PayloadAction<{ bookId: number; cfiLocation: string }>,
    ) {
      const { bookId, cfiLocation } = action.payload;
      const book = state.books.find((b) => b.id === bookId);
      if (book) {
        book.readingProgress = {
          ...book.readingProgress,
          cfiLocation,
          percentComplete: book.readingProgress?.percentComplete ?? 0,
        };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLibraryData.fulfilled, (_, action) => {
        return action.payload;
      })
      .addCase(addBookmark.fulfilled, (state, action) => {
        const { bookId, bookmark } = action.payload;
        const book = state.books.find((b) => b.id === bookId);
        if (book) {
          book.bookmarks = book.bookmarks
            ? [...book.bookmarks, bookmark]
            : [bookmark];
        }
      })
      .addCase(removeBookmark.fulfilled, (state, action) => {
        const { bookId, markId } = action.payload;
        const book = state.books.find((b) => b.id === bookId);
        if (book?.bookmarks) {
          book.bookmarks = book.bookmarks.filter((bm) => bm.id !== markId);
        }
      })
      .addCase(updateBookmark.fulfilled, (state, action) => {
        const { bookId, bookmark } = action.payload;
        const book = state.books.find((b) => b.id === bookId);
        if (book?.bookmarks) {
          const index = book.bookmarks.findIndex((bm) => bm.id === bookmark.id);
          if (index !== -1) {
            book.bookmarks[index] = bookmark;
          }
        }
      })
      .addCase(updateReadingProgress.fulfilled, (state, action) => {
        const { bookId, cfiLocation, percentComplete } = action.payload;
        const book = state.books.find((b) => b.id === bookId);
        if (book) {
          book.readingProgress = {
            ...book.readingProgress,
            cfiLocation,
            percentComplete,
          };
        }
      })
      .addCase(fixMisMatch.fulfilled, (state, action) => {
        const updated = action.payload;
        const index = state.books.findIndex((b) => b.id === updated.id);
        if (index !== -1) {
          state.books[index] = updated;
        }
      })
      .addCase(addToToReadList.fulfilled, (state, action) => {
        const { bookId, collection } = action.payload;
        const book = state.books.find((b) => b.id === bookId);
        if (book && !book.collections.some((c) => c.id === collection.id)) {
          book.collections.push(collection);
        }
      })
      .addCase(removeFromToReadList.fulfilled, (state, action) => {
        const book = state.books.find((b) => b.id === action.payload.bookId);
        if (book) {
          book.collections = book.collections.filter(
            (c) => c.collectionTitle !== "To Read",
          );
        }
      })
      .addCase(markAsComplete.fulfilled, (state, action) => {
        const bookId = action.payload.bookId;
        const isComplete = action.payload.isComplete;
        if (bookId) {
          const book = state.books.find((book) => book.id === bookId);
          if (book?.readingProgress) {
            book.readingProgress.isComplete = isComplete;
          }
        }
      })
      .addCase(resetReadingProgress.fulfilled, (state, action) => {
        const bookId = action.payload.bookId;
        const book = state.books.find((book) => book.id === bookId);
        if (book) {
          book.readingProgress = {
            ...book.readingProgress,
            cfiLocation: "",
            percentComplete: 0,
            lastRead: null,
          };
        }
      })
      .addCase(deleteBook.fulfilled, (state, action) => {
        const bookId = action.payload.bookId;
        if (bookId) {
          state.books = state.books.filter((book) => book.id !== bookId);
        }
      });
  },
});

export const { setLibrary, updateOfflineReadingProgress } =
  LibrarySlice.actions;
export default LibrarySlice.reducer;
