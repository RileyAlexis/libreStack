import { useEffect, type Dispatch, type SetStateAction } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, useParams } from "react-router";
import type { AppDispatch } from "@/redux/store";
import type { LibreRootState } from "@/types/LibreRootState";
import { truncate } from "./Helpers/truncate";

// Actions
import { addBookmark, removeBookmark } from "@/redux/reducers/LibraryReducer";
import { clearLocationStack } from "@/redux/reducers/LocationStackReducer";
import { addBookmarkSyncStack } from "@/redux/reducers/SyncReducer";
import {
  closeBookmarkDrawer,
  closeReaderLayoutDrawer,
  closeTocDrawer,
  toggleReaderLayoutDrawer,
} from "@/redux/reducers/ReaderUiDrawers";

// UI
import { Typography, IconButton } from "@mui/material";
import { themeByReadingTheme } from "./Helpers/themeByReadingTheme";
import { BookTypeIcon, CircleXIcon, BookmarkIcon } from "lucide-react";

import "./InReaderTopBarProse.css";
import {
  iconMargin,
  iconSize,
  iconStrokeWidth,
} from "./Helpers/readerConstants";
import { InReaderLayout } from "./InReaderLayout";

interface InReaderTopBarProseProps {
  bookInfo: {
    title: string;
    chapterTitle: string;
    chapterPage: number;
    chapterPages: number;
    bookPercent: number;
  };
  progress: string;
  setSuppresPageCalc: Dispatch<SetStateAction<boolean>>;
  isMenuShowing: boolean;
}

export const InReaderTopBarProse: React.FC<InReaderTopBarProseProps> = ({
  bookInfo,
  progress,
  setSuppresPageCalc,
  isMenuShowing,
}) => {
  const { id } = useParams();
  // const isTouchDevice = /iPad|iPhone|iPod|Android/.test(navigator.userAgent);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const authStatus = useSelector(
    (state: LibreRootState) => state.auth.authStatus,
  );
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const readerUiDrawers = useSelector(
    (state: LibreRootState) => state.readerUiDrawers,
  );
  const bookmarks = useSelector((state: LibreRootState) =>
    state.library.books.find((b) => b.id === Number(id)),
  )?.bookmarks;
  const theme = themeByReadingTheme[appSettings.readingTheme];

  const isCurrentPageBookmarked =
    bookmarks?.some((mark) => mark.cfiLocation === progress) ?? false;

  const handleOpenFormatDialog = () => {
    dispatch(toggleReaderLayoutDrawer());
  };

  const handleSetBookmark = () => {
    if (isCurrentPageBookmarked) {
      const mark = bookmarks?.find((mark) => mark.cfiLocation === progress);
      if (mark?.id && id) {
        dispatch(removeBookmark({ bookId: Number(id), markId: mark.id }));
      }
      if (mark?.id && id && authStatus === "offline")
        dispatch(
          addBookmarkSyncStack({
            bookId: Number(id),
            id: mark.id,
            action: "delete",
            cfiLocation: mark.cfiLocation,
            name: mark.name,
          }),
        );
    } else {
      const tempId = -Date.now();
      if (authStatus === "offline") {
        dispatch(
          addBookmarkSyncStack({
            bookId: Number(id),
            id: tempId,
            action: "create",
            cfiLocation: progress,
            name: `${bookInfo.chapterTitle} pg ${bookInfo.chapterPage}`,
          }),
        );
      }
      dispatch(
        addBookmark({
          bookId: Number(id),
          name: `${bookInfo.chapterTitle} pg ${bookInfo.chapterPage}`,
          tempId: tempId,
          cfiLocation: progress,
        }),
      );
    }
  };

  const handleCloseBook = () => {
    dispatch(closeReaderLayoutDrawer());
    dispatch(closeTocDrawer());
    dispatch(closeBookmarkDrawer());
    dispatch(clearLocationStack());
    navigate(-1);
  };

  useEffect(() => {
    if (readerUiDrawers.isReaderLayoutOpen) setSuppresPageCalc(true);
    else setSuppresPageCalc(false);
  }, [readerUiDrawers.isReaderLayoutOpen]);

  return (
    <div
      className={`inReaderTopBar ${isMenuShowing ? "isVisible" : ""}`}
      style={{
        background: theme.menuBackground,
      }}
    >
      <div className="inReaderTopBarControlsMobileOuter">
        <div className="inReaderTopBarControlsMobileInner">
          <IconButton
            onClick={handleOpenFormatDialog}
            aria-label="Open Formatting Dialog"
            style={{
              background: readerUiDrawers.isReaderLayoutOpen
                ? theme.activeButton
                : "",
              marginTop: iconMargin,
              marginBottom: iconMargin,
              marginLeft: iconMargin,
            }}
          >
            <BookTypeIcon
              size={iconSize}
              strokeWidth={iconStrokeWidth}
              color={theme.iconColor}
            />
          </IconButton>
          <Typography
            style={{
              color: theme.lightText,
              fontFamily: appSettings.readingFont.value,
              fontSize: `${localSettings.readingFontSize}px`,
            }}
          >
            {truncate(bookInfo.chapterTitle, 35)}
          </Typography>
          <IconButton
            onClick={handleSetBookmark}
            aria-label="Bookmark Page"
            style={{
              color: theme.color,
            }}
          >
            {isCurrentPageBookmarked && (
              <BookmarkIcon
                fill="var(--primary)"
                stroke=""
                size={iconSize}
                strokeWidth={iconStrokeWidth}
                color={theme.iconColor}
              />
            )}
            {!isCurrentPageBookmarked && (
              <BookmarkIcon size={iconSize} strokeWidth={iconStrokeWidth} />
            )}
          </IconButton>
        </div>
        <IconButton
          onClick={handleCloseBook}
          aria-label="Close Book"
          style={{
            color: theme.color,
          }}
        >
          <CircleXIcon size={iconSize} strokeWidth={iconStrokeWidth} />
        </IconButton>
      </div>

      <InReaderLayout />
    </div>
  );
};
