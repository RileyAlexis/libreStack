import {
  createSlice,
  type PayloadAction,
  createAsyncThunk,
} from "@reduxjs/toolkit";
import type { LibraryType } from "../../types/LibraryType";
import { api } from "@/utils/api";
import type { BookmarkType } from "@/types/BookType";
import type { LibreRootState } from "@/types/LibreRootState";

export const fetchLibraryData = createAsyncThunk(
  "library/fetchLibraryData",
  async (libraryId: number, { rejectWithValue }) => {
    console.trace("Fetching Library Data", libraryId);
    if (libraryId === 0) libraryId = 1;
    try {
      const response = await api.get(
        `/Library/getLibrary?libraryId=${libraryId}`,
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
      });
  },
});

export const { setLibrary } = LibrarySlice.actions;
export default LibrarySlice.reducer;
