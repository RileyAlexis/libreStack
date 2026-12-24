import { useEffect, useRef, useMemo, useLayoutEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router";
import {
  getFontScale,
  MIN_ICON_SIZE,
  getBottomPositionScale,
  getColumnGap,
  getRowGap,
} from "./deviceSettings";

//Types
import type { AppDispatch } from "@/redux/store";
import type { LibreRootState } from "../../types/LibreRootState";

//Actions
import { fetchLibraryData } from "@/redux/reducers/LibraryReducer";
import { fetchLibraryList } from "@/redux/reducers/LibraryListReducer";
import { selectFilteredLibraryState } from "@/redux/Selectors/LibrarySelector";
import { BookCard } from "./BookCard/BookCard";

// Components
import { BottomControls } from "../BottomControls/BottomControls";
import { LibraryHeaderControls } from "./LibraryHeaderControls";
import { SeriesCard } from "./SeriesCard/SeriesCard";
import { CollectionCard } from "./CollectionCard/CollectionCard";

// UI
import { CircularProgress, Typography } from "@mui/material";

import "./Library.css";
import { checkComicVineAvailbility } from "@/redux/reducers/ReaderUiDrawers";

export const Library: React.FC = () => {
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();

  const loadedLibraryId = useSelector(
    (state: LibreRootState) => state.library.id,
  );
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const librarySearchTerm = useSelector(
    (state: LibreRootState) => state.selections.librarySearchTerm,
  );
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );

  const selectFiltered = useMemo(
    () => selectFilteredLibraryState(librarySearchTerm),
    [librarySearchTerm],
  );
  const libraryEntries = useSelector(selectFiltered);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [fontScale, setFontScale] = useState(
    getFontScale(localSettings.libraryCoverSize.selected),
  );
  const [iconSize, setIconSize] = useState(
    Math.max(
      MIN_ICON_SIZE,
      24 * getFontScale(localSettings.libraryCoverSize.selected),
    ),
  );
  const [bottomControlsPosition, setBottomControlsPosition] = useState(
    getBottomPositionScale(localSettings.libraryCoverSize.selected),
  );
  const [columnGap, setColumnGap] = useState(
    getColumnGap(localSettings.libraryCoverSize.selected),
  );
  const [rowGap, setRowGap] = useState(
    getRowGap(localSettings.libraryCoverSize.selected),
  );

  useEffect(() => {
    const saved = sessionStorage.getItem(`libraryScroll:${location.key}`);
    if (saved && scrollRef.current) {
      scrollRef.current.scrollTop = parseInt(saved, 10);
    }
    dispatch(checkComicVineAvailbility());
  }, []);

  useEffect(() => {
    dispatch(fetchLibraryList())
      .unwrap()
      .catch((err) => console.error(err));
  }, [location.pathname]);

  useEffect(() => {
    const requestId = appSettings.lastSelectedLibrary || 1;
    if (libraryEntries.length > 0 && loadedLibraryId === requestId) return;
    dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
  }, [appSettings.lastSelectedLibrary]);

  const handleScroll = () => {
    if (scrollRef.current) {
      sessionStorage.setItem(
        `libraryScroll:${location.key}`,
        String(scrollRef.current.scrollTop),
      );
    }
  };

  useLayoutEffect(() => {
    setFontScale(getFontScale(localSettings.libraryCoverSize.selected));
    setBottomControlsPosition(
      getBottomPositionScale(localSettings.libraryCoverSize.selected),
    );
    setIconSize(
      Math.max(
        MIN_ICON_SIZE,
        24 * getFontScale(localSettings.libraryCoverSize.selected),
      ),
    );
    setColumnGap(getColumnGap(localSettings.libraryCoverSize.selected));
    setRowGap(getRowGap(localSettings.libraryCoverSize.selected));
  }, [localSettings.libraryCoverSize.selected]);

  return (
    <div className="libraryContainer">
      <LibraryHeaderControls libraryEntries={libraryEntries} />
      {appSettings.isLibraryLoading && (
        <div className="libraryLoader">
          <CircularProgress size={48} sx={{ mr: 1, zIndex: 50 }} />
        </div>
      )}
      {!appSettings.isLibraryLoading && (
        <div
          className="booksContainer"
          ref={scrollRef}
          onScroll={handleScroll}
          style={{
            columnGap: `${columnGap}em`,
            rowGap: `${rowGap}em`,
          }}
        >
          {libraryEntries.length === 0 && (
            <div className="libraryNoBooksContainer">
              {appSettings.libraryLayout.showOnlyDownloaded && (
                <Typography variant="h5">No Downloaded Books</Typography>
              )}
              {!appSettings.libraryLayout.showOnlyDownloaded && (
                <Typography variant="h5">No Books to Display</Typography>
              )}
            </div>
          )}
          {libraryEntries.length > 0 &&
            libraryEntries.map((item) =>
              item.entryKind === "collection" ? (
                <CollectionCard
                  key={`collection-${item.collectionId}`}
                  collection={item}
                />
              ) : item.entryKind === "series" ? (
                <SeriesCard key={`series-${item.seriesId}`} series={item} />
              ) : (
                <BookCard
                  key={item.book!.id}
                  book={item.book!}
                  bottomControlsPosition={bottomControlsPosition}
                  fontScale={fontScale}
                  iconSize={iconSize}
                />
              ),
            )}
        </div>
      )}
      <BottomControls />
    </div>
  );
};
