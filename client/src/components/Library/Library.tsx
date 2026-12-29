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
import { CircularProgress, Fab, Typography, Fade } from "@mui/material";
import { ArrowUpIcon, RefreshCwIcon } from "lucide-react";

import "./Library.css";
import { checkComicVineAvailbility } from "@/redux/reducers/ReaderUiDrawers";
import { usePullToRefresh } from "./usePullToRefresh";

export const Library: React.FC = () => {
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();
  const isSmall = window.innerWidth < 600;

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
  const isOffline = useSelector(
    (state: LibreRootState) => state.auth.authStatus !== "authenticated",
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
  const [showScrollTop, setShowScrollTop] = useState(false);

  const { pullHandlers, progress } = usePullToRefresh(
    () => dispatch(fetchLibraryData(appSettings.lastSelectedLibrary)),
    !isOffline && !appSettings.isLibraryLoading,
  );

  useEffect(() => {
    const saved = sessionStorage.getItem(`libraryScroll:${location.key}`);
    if (saved && scrollRef.current) {
      scrollRef.current.scrollTop = parseInt(saved, 10);
    }
    dispatch(checkComicVineAvailbility());
  }, []);

  useEffect(() => {
    if (appSettings.isLibraryLoading) setShowScrollTop(false);
  }, [appSettings.isLibraryLoading]);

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
      setShowScrollTop(scrollRef.current.scrollTop > 1200);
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
        <>
          {!isOffline && (
            <div className="pullIndicator" style={{ opacity: progress }}>
              <RefreshCwIcon
                size={20}
                style={{ transform: `rotate(${progress * 360}deg)` }}
              />
              <Typography variant="body1">
                {progress < 1 ? "Pull To Refresh" : "Release To Refresh"}
              </Typography>
            </div>
          )}
          <div
            className="booksContainer"
            ref={scrollRef}
            onScroll={handleScroll}
            {...pullHandlers}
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
        </>
      )}
      <Fade
        in={showScrollTop && !appSettings.isLibraryLoading}
        timeout={400}
        unmountOnExit
      >
        <Fab
          className="scrollTopButton"
          size="small"
          aria-label="Scroll to top"
          onClick={() =>
            scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })
          }
        >
          <ArrowUpIcon size={20} />
        </Fab>
      </Fade>
      {!isSmall && (
        <Fade
          in={showScrollTop && !appSettings.isLibraryLoading}
          timeout={400}
          unmountOnExit
        >
          <Fab
            className="scrollTopButtonRight"
            size="small"
            aria-label="Scroll to top"
            onClick={() =>
              scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })
            }
          >
            <ArrowUpIcon size={20} />
          </Fab>
        </Fade>
      )}
      <BottomControls />
    </div>
  );
};
