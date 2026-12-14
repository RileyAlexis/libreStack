import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SelectType } from "@/types/SelectType";

const initialState: SelectType = {
  librarySearchTerm: "",
  selectedBooks: [],
};

const SelectSlice = createSlice({
  name: "selection",
  initialState: initialState,
  reducers: {
    selectBook(state, action: PayloadAction<number>) {
      state.selectedBooks.push(action.payload);
    },
    selectMultipleBooks(state, action: PayloadAction<number[]>) {
      const list = action.payload.filter((item) =>
        state.selectedBooks.find((index) => index !== item),
      );
      for (const index of list) {
        state.selectedBooks.push(index);
      }
    },
    unSelectBook(state, action: PayloadAction<number>) {
      state.selectedBooks = state.selectedBooks.filter(
        (book) => book !== action.payload,
      );
    },
    setSearchTerm(state, action: PayloadAction<string>) {
      state.librarySearchTerm = action.payload;
    },
    clearSelectedBooks(state) {
      state.selectedBooks = [];
    },
  },
});

export const {
  selectBook,
  selectMultipleBooks,
  unSelectBook,
  setSearchTerm,
  clearSelectedBooks,
} = SelectSlice.actions;
export default SelectSlice.reducer;
