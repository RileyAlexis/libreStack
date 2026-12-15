import type { ReaderUiDrawersType } from "@/types/ReaderUIDrawers";

import { createSlice } from "@reduxjs/toolkit";

const initialState: ReaderUiDrawersType = {
  isTocOpen: false,
  isBookmarksOpen: false,
  isReaderLayoutOpen: false,
};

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
