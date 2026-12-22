import type { ReaderUiDrawersType } from "@/types/ReaderUIDrawers";
import { api } from "@/utils/api";

import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

const initialState: ReaderUiDrawersType = {
  isTocOpen: false,
  isBookmarksOpen: false,
  isReaderLayoutOpen: false,
  isComicVineAvailable: false,
};

export const checkComicVineAvailbility = createAsyncThunk(
  "readerUiDrawer/checkComicVine",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("ComicVine/isComicVineAvailable");
      return response.data;
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

const ReaderUiDrawers = createSlice({
  name: "readerUiDrawers",
  initialState: initialState,
  reducers: {
    toggleTocDrawer(state) {
      state.isTocOpen = !state.isTocOpen;
    },
    closeTocDrawer(state) {
      state.isTocOpen = false;
    },
    toggleBookmarkDrawer(state) {
      state.isBookmarksOpen = !state.isBookmarksOpen;
    },
    closeBookmarkDrawer(state) {
      state.isBookmarksOpen = false;
    },
    toggleReaderLayoutDrawer(state) {
      state.isReaderLayoutOpen = !state.isReaderLayoutOpen;
    },
    closeReaderLayoutDrawer(state) {
      state.isReaderLayoutOpen = false;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(checkComicVineAvailbility.fulfilled, (state, action) => {
      state.isComicVineAvailable = action.payload;
    });
  },
});

export const {
  toggleTocDrawer,
  closeTocDrawer,
  toggleBookmarkDrawer,
  closeBookmarkDrawer,
  toggleReaderLayoutDrawer,
  closeReaderLayoutDrawer,
} = ReaderUiDrawers.actions;
export default ReaderUiDrawers.reducer;
