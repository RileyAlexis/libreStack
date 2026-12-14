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
      const newBooks = action.payload.filter(
        (id) => !state.selectedBooks.includes(id),
      );

      // Push only the unique new books into the state
      for (const id of newBooks) {
        state.selectedBooks.push(id);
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
