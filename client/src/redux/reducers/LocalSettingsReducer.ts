import type {
  CoverSizes,
  LocalSettingsType,
  ReadingMarginsProse,
  ReadingMarginsType,
  TotalPagesCalc,
} from "@/types/LocalSettingsType";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

const initialState: LocalSettingsType = {
  keepAwake: 3,
  readingMargins: {
    top: 0.5,
    left: 0.5,
    right: 0.5,
    bottom: 0.5,
  },
  readingMarginsProse: {
    vertical: 1,
    horizontal: 1,
  },
  readingFontSize: 18,
  lineHeight: 1.5,
  letterSpacing: "normal",
  wordSpacing: "normal",
  justification: "full",
  isSideMarginsLinked: true,
  isTopMarginsLinked: true,
  libraryCoverSize: {
    width: 200,
    height: 350,
    selected: "m",
  },
  useEpubJs: false,
  totalPages: [],
};

interface CoverSizeSetter {
  width: number;
  selected: CoverSizes;
}

const LocalSettings = createSlice({
  name: "localSettings",
  initialState: initialState,
  reducers: {
    setKeepAwakeTimer(state, action: PayloadAction<number>) {
      if (state.keepAwake === undefined || state.keepAwake === null) {
        state.keepAwake = 3;
      } else state.keepAwake = action.payload;
    },
    setReadingMargins(state, action: PayloadAction<ReadingMarginsType>) {
      state.readingMargins = action.payload;
    },
    setReadingMarginsProse(state, action: PayloadAction<ReadingMarginsProse>) {
      state.readingMarginsProse = action.payload;
    },
    toggleSideMarginLink(state) {
      state.isSideMarginsLinked = !state.isSideMarginsLinked;
    },
    toggleTopMarginLink(state) {
      state.isTopMarginsLinked = !state.isTopMarginsLinked;
    },
    setReadingFontSize(state, action: PayloadAction<number>) {
      state.readingFontSize = action.payload;
    },
    setLineHeight(state, action: PayloadAction<number>) {
      state.lineHeight = action.payload;
    },
    setCoverSize(state, action: PayloadAction<CoverSizeSetter>) {
      state.libraryCoverSize.width = action.payload.width;
      state.libraryCoverSize.height = (action.payload.width / 1.75) * 3;
      state.libraryCoverSize.selected = action.payload.selected;
    },
    setLetterSpacing(state, action: PayloadAction<number | "normal">) {
      if (action.payload === "normal") state.letterSpacing = action.payload;
      else state.letterSpacing = Number(action.payload.toFixed(2));
    },
    setWordSpacing(state, action: PayloadAction<number | "normal">) {
      if (action.payload === "normal") state.wordSpacing = action.payload;
      else state.wordSpacing = Number(action.payload.toFixed(2));
    },
    setJustification(state, action: PayloadAction<"left" | "full" | "right">) {
      state.justification = action.payload;
    },
    toggleEpubJs(state) {
      state.useEpubJs = !state.useEpubJs;
    },
    setTotalPages(state, action: PayloadAction<TotalPagesCalc>) {
      const index = state.totalPages.findIndex(
        (item) => item.bookId === action.payload.bookId,
      );
      if (index !== -1) {
        state.totalPages[index] = action.payload;
      } else {
        state.totalPages.push(action.payload);
      }
    },
  },
});

export const {
  setKeepAwakeTimer,
  setReadingMargins,
  setReadingMarginsProse,
  toggleSideMarginLink,
  toggleTopMarginLink,
  setLineHeight,
  setCoverSize,
  setLetterSpacing,
  setWordSpacing,
  setReadingFontSize,
  setJustification,
  toggleEpubJs,
  setTotalPages,
} = LocalSettings.actions;
export default LocalSettings.reducer;
