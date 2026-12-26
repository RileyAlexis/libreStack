import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import type { LibreRootState } from "@/types/LibreRootState";
import {
  setAppSettings,
  switchLibraryAsHome,
  setReadingFont,
  setSpread,
  setReadingTheme,
  setLayout,
  setSortBy,
  setAscending,
  setLastSelectedLibrary,
  saveUserSettings,
  setShowCurrentlyReading,
  setShowToRead,
} from "./reducers/AppSettingsReducer";

export const listenerMiddleware = createListenerMiddleware();

listenerMiddleware.startListening({
  matcher: isAnyOf(
    setAppSettings,
    switchLibraryAsHome,
    setReadingFont,
    setSpread,
    setReadingTheme,
    setLayout,
    setShowCurrentlyReading,
    setShowToRead,
    setSortBy,
    setAscending,
    setLastSelectedLibrary,
  ),
  effect: async (_action, listenerApi) => {
    // debounce: cancel any pending save if another change comes in quickly
    listenerApi.cancelActiveListeners();
    await listenerApi.delay(800);

    const state = listenerApi.getState() as LibreRootState;
    await listenerApi.dispatch(saveUserSettings(state.appSettings));
  },
});
