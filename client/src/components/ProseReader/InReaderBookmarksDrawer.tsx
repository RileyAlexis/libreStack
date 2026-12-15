import { useRef } from "react";
import { createPortal } from "react-dom";
import type { Dispatch, SetStateAction } from "react";
import { useParams } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import type { LibreRootState } from "@/types/LibreRootState";
import type { AppDispatch } from "@/redux/store";

// Prose
import type { AppReader } from "./ProseReader";

// UI
import type { ReadingThemeType } from "@/types/AppSettings";
import {
  type CustomProseTheme,
  readerThemeLight,
  readerThemeDark,
  readerThemeMediumDark,
  readerThemeMediumLight,
  readerThemePaper,
} from "./customThemes";

// Components
import { BookmarkCardProse } from "./BookmarkCardProse";

import "./InReaderBookmarksDrawer.css";
import { Typography } from "@mui/material";
import { closeBookmarkDrawer } from "@/redux/reducers/ReaderUiDrawers";

const themeByReadingTheme: Record<ReadingThemeType, CustomProseTheme> = {
  light: readerThemeLight,
  dark: readerThemeDark,
  paper: readerThemePaper,
  "medium-dark": readerThemeMediumDark,
  "medium-light": readerThemeMediumLight,
};

const SWIPE_THRESHOLD = 60;

interface InReaderBookmarksDrawerProps {
  readerRef: React.RefObject<AppReader | null>;
  handleGoToBookmark: (title: string, href: string) => void;
}

export const InReaderBookmarksDrawer: React.FC<
  InReaderBookmarksDrawerProps
> = ({ handleGoToBookmark }) => {
  const { id } = useParams();
  const mountNode = document.body;
  const dispatch = useDispatch<AppDispatch>();
  const bookmarks = useSelector(
    (state: LibreRootState) =>
      state.library.books.find((book) => book.id === Number(id))?.bookmarks,
  );
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const isBookmarksOpen = useSelector(
    (state: LibreRootState) => state.readerUiDrawers.isBookmarksOpen,
  );
  const theme = themeByReadingTheme[appSettings.readingTheme];

  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;

    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (dx > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      dispatch(closeBookmarkDrawer());
    }
  };

  return createPortal(
    <div
      className={`bookmarkDrawerContainer ${isBookmarksOpen ? "isVisible" : ""}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="bookmarkContentContainer">
        <div
          className="bookmarkLineContainer"
          style={{
            background: theme.readerBackground,
            textAlign: "center",
            borderRadius: "10px",
            marginBottom: "1.5em",
            border: `2px solid ${theme.borderRingColor}`,
          }}
        >
          {" "}
          <Typography
            variant="body1"
            style={{
              color: theme.lightText,
              fontWeight: 800,
              fontFamily: appSettings.readingFont.value,
              fontSize: `${localSettings.readingFontSize}pt`,
            }}
          >
            Bookmarks
          </Typography>
        </div>
        {bookmarks?.map((bookmark) => (
          <div
            key={bookmark.id}
            className="bookmarkLineContainer"
            style={{
              background: theme.readerBackground,
              fontFamily: appSettings.readingFont.value,
              fontSize: `${localSettings.readingFontSize}px`,
              border: `2px solid ${theme.borderRingColor}`,
            }}
          >
            <BookmarkCardProse
              bookmark={bookmark}
              handleGoToBookmark={handleGoToBookmark}
              theme={theme}
            />
          </div>
        ))}
      </div>
    </div>,
    mountNode,
  );
};
