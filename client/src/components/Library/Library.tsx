import { useEffect, useRef, useMemo, useLayoutEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router";

//Types
import type { AppDispatch } from "@/redux/store";
import type { LibreRootState } from "../../types/LibreRootState";
import type { CoverSizes } from "@/types/LocalSettingsType";

//Actions
import { fetchLibraryData } from "@/redux/reducers/LibraryReducer";
import { fetchLibraryList } from "@/redux/reducers/LibraryListReducer";
import { selectFilteredLibraryState } from "@/redux/Selectors/LibrarySelector";
import { BookCard } from "./BookCard/BookCard";
import { setIsLibraryLoading } from "@/redux/reducers/AppSettingsReducer";

// Components
import { BottomControls } from "../BottomControls/BottomControls";
import { LibraryHeaderControls } from "./LibraryHeaderControls";
import { SeriesCard } from "./SeriesCard/SeriesCard";
import { CollectionCard } from "./CollectionCard/CollectionCard";

// UI
import { CircularProgress } from "@mui/material";

import "./Library.css";

type Device = "phone" | "tablet" | "desktop";

const FONT_SCALES: Record<Device, Record<CoverSizes, number>> = {
  phone: { xs: 0, s: 0.6, m: 1, lg: 1.4, xl: 0 },
  tablet: { xs: 0.2, s: 0.6, m: 1, lg: 1.3, xl: 1.4 },
  desktop: { xs: 0.5, s: 0.8, m: 1, lg: 1.4, xl: 1.6 },
};

const MIN_ICON_SIZE = 16;
const BOTTOM_CONTROLS_POSITION: Record<Device, Record<CoverSizes, number>> = {
  phone: { xs: 0, s: -12, m: -10, lg: -6, xl: 0 },
  tablet: { xs: -8, s: -8, m: -4, lg: 0, xl: 0 },
  desktop: { xs: -8, s: -8, m: -4, lg: 0, xl: 0 },
};

const getDevice = (): Device => {
  const w = window.innerWidth;
  if (w < 600) return "phone";
  if (w < 1200) return "tablet";
  return "desktop";
};

const getFontScale = (scale: CoverSizes) => {
  return FONT_SCALES[getDevice()][scale];
};

const getBottomPositionScale = (scale: CoverSizes) => {
  return BOTTOM_CONTROLS_POSITION[getDevice()][scale];
};

export const Library: React.FC = () => {
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();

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

  useEffect(() => {
    const saved = sessionStorage.getItem(`libraryScroll:${location.key}`);
    if (saved && scrollRef.current) {
      scrollRef.current.scrollTop = parseInt(saved, 10);
    }
  }, []);

  useEffect(() => {
    dispatch(setIsLibraryLoading(true));
    dispatch(fetchLibraryList())
      .unwrap()
      .catch((err) => console.error(err))
      .finally(() => dispatch(setIsLibraryLoading(false)));
  }, [location.pathname]);

  useEffect(() => {
    if (
      appSettings.lastSelectedLibrary !== 0 ||
      appSettings.lastSelectedLibrary !== undefined
    ) {
      dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
    }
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
  }, [localSettings.libraryCoverSize.selected]);

  // ! Debug
  useEffect(() => {
    console.log("bottomContrrolsPosition", bottomControlsPosition);
  }, [bottomControlsPosition]);

  useEffect(() => {
    console.log("fontScale", fontScale);
  }, [fontScale]);

  useEffect(() => {
    console.log("Selected size", localSettings.libraryCoverSize.selected);
  }, [localSettings.libraryCoverSize.selected]);
  // ! End Debug

  return (
    <div className="libraryContainer">
      <LibraryHeaderControls />
      {appSettings.isLibraryLoading && (
        <div className="libraryLoader">
          <CircularProgress size={48} sx={{ mr: 1 }} />
        </div>
      )}

      <div className="booksContainer" ref={scrollRef} onScroll={handleScroll}>
        {libraryEntries.map((item) =>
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
      <BottomControls />
    </div>
  );
};
