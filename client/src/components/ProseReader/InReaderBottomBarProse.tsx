import { useDispatch, useSelector } from "react-redux";
import type { BookType } from "@/types/BookType";
import type { AppDispatch } from "@/redux/store";

// Actions
import {
  setReadingLocation,
  addLocationStack,
  removeMostRecentStack,
  clearLocationStack,
} from "@/redux/reducers/LocationStackReducer";
import {
  closeBookmarkDrawer,
  toggleBookmarkDrawer,
  toggleTocDrawer,
} from "@/redux/reducers/ReaderUiDrawers";

// Prose
import type { Manifest } from "@prose-reader/core";
import type { AppReader } from "./ProseReader";

// UI
import {
  Typography,
  Button,
  Tooltip,
  IconButton,
  CircularProgress,
} from "@mui/material";
import {
  BookBookmarkIcon,
  PanelLeftOpenIcon,
  StepBackIcon,
  EraserIcon,
} from "lucide-react";
import {
  type CustomProseTheme,
  readerThemeLight,
  readerThemeDark,
  readerThemeMediumDark,
  readerThemeMediumLight,
  readerThemePaper,
} from "./customThemes";
import type { ReadingThemeType } from "@/types/AppSettings";

// Components
import { InReaderTocDrawer } from "./InReaderTocDrawer";

import { InReaderBookmarksDrawer } from "./InReaderBookmarksDrawer";
import type { LibreRootState } from "@/types/LibreRootState";

import "./InReaderBottomBarProse.css";

const themeByReadingTheme: Record<ReadingThemeType, CustomProseTheme> = {
  light: readerThemeLight,
  dark: readerThemeDark,
  paper: readerThemePaper,
  "medium-dark": readerThemeMediumDark,
  "medium-light": readerThemeMediumLight,
};

interface InReaderBottomBarProseProps {
  bookInfo: {
    title: string;
    chapterTitle: string;
    chapterPage: number;
    chapterPages: number;
    bookPercent: number;
  };
  toc: NonNullable<Manifest["nav"]>["toc"];
  readerRef: React.RefObject<AppReader | null>;
  book: BookType | undefined;
  currentPage: number;
  totalPages: number | undefined;
  isCalculatingTotalPages: boolean;
  isMenuShowing: boolean;
}

export const InReaderBottomBarProse: React.FC<InReaderBottomBarProseProps> = ({
  bookInfo,
  toc,
  book,
  readerRef,
  currentPage,
  totalPages,
  isCalculatingTotalPages,
  isMenuShowing,
}) => {
  const isSmallScreen = window.innerWidth <= 450;
  const locationStack = useSelector(
    (state: LibreRootState) => state.locationStack,
  );
  const readerUiDrawers = useSelector(
    (state: LibreRootState) => state.readerUiDrawers,
  );
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const theme = themeByReadingTheme[appSettings.readingTheme];
  const dispatch = useDispatch<AppDispatch>();

  const handleOpenDrawer = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(toggleTocDrawer());
  };

  const handleOpenBookmarks = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(toggleBookmarkDrawer());
  };

  const handleToGoToc = (title: string, href: string) => {
    const data = readerRef.current?.navigation.getNavigation().anchor?.cfi;
    if (locationStack.readingCfiLocation === "") {
      dispatch(setReadingLocation(data ?? ""));
    } else {
      dispatch(addLocationStack({ title: title, cfiLocation: data ?? "" }));
    }
    readerRef.current?.navigation.goToUrl(`file://${href}`);
  };

  const handleGoToBookmark = (title: string, href: string) => {
    dispatch(closeBookmarkDrawer());
    const data = readerRef.current?.navigation.getNavigation().anchor?.cfi;
    if (locationStack.readingCfiLocation === "") {
      dispatch(setReadingLocation(data ?? ""));
    } else {
      dispatch(addLocationStack({ title: title, cfiLocation: data ?? "" }));
    }
    readerRef.current?.navigation.goToCfi(href);
  };

  const handleNavigate = (href: string) => {
    readerRef.current?.navigation.goToCfi(href);
  };

  const handleNavigateBack = (href: string) => {
    dispatch(removeMostRecentStack());
    handleNavigate(href);
  };

  const handleResetStack = () => {
    dispatch(clearLocationStack());
  };

  return (
    <div className={`inReaderBottomBar ${isMenuShowing ? "isVisible" : ""}`}>
      <div className="inReaderBottomBarContent">
        <IconButton
          onClick={(e) => handleOpenDrawer(e)}
          aria-label="Open Spine"
          style={{
            background: readerUiDrawers.isTocOpen ? theme.activeButton : "",
            marginLeft: "0.25em",
            marginTop: "0.5em",
          }}
        >
          <PanelLeftOpenIcon
            size={40}
            strokeWidth={2}
            color={theme.iconColor}
          />
        </IconButton>
        <div className="inReaderBottomBarContainer">
          <div className="inReaderBottomBarText">
            {!isSmallScreen && (
              <div className="inReaderBottomBarProgress">
                <Typography>
                  {bookInfo.chapterPage} of {bookInfo.chapterPages} in chapter
                </Typography>
                {!isCalculatingTotalPages && (
                  <Typography>
                    {currentPage} of {totalPages} in Book
                  </Typography>
                )}
                {isCalculatingTotalPages && <CircularProgress size={18} />}
              </div>
            )}
            {!isSmallScreen && (
              <div className="inReaderBottomBarInfo">
                <Typography>{book?.title}</Typography>
              </div>
            )}

            {isSmallScreen && (
              <div className="inReaderBottomBarProgress">
                <Typography variant="caption">
                  ch:{bookInfo.chapterPage}/{bookInfo.chapterPages}
                </Typography>
                {!isCalculatingTotalPages && (
                  <Typography variant="caption">
                    bk:{currentPage} / {totalPages}
                  </Typography>
                )}
                {isCalculatingTotalPages && <CircularProgress size={18} />}
              </div>
            )}
          </div>
          <div
            className={`inReaderBottomBarStackButtons ${locationStack.stack.length > 0 ? "is-visible" : ""}`}
          >
            <Button
              size="small"
              startIcon={<StepBackIcon size={18} />}
              variant="text"
              onClick={() =>
                handleNavigateBack(
                  locationStack.stack.at(-2)?.cfiLocation ??
                    locationStack.readingCfiLocation,
                )
              }
            >
              <div id="locationStackTitle">
                <Typography variant="caption">
                  {locationStack.stack.at(-2)?.title ?? "Original"}
                </Typography>
              </div>
            </Button>
            <Tooltip title="Clear Navigation Stack">
              <IconButton onClick={handleResetStack}>
                <EraserIcon size={18} />
              </IconButton>
            </Tooltip>
          </div>
        </div>
        <IconButton
          onClick={(e) => handleOpenBookmarks(e)}
          aria-label="Open Bookmakrs"
          style={{
            background: readerUiDrawers.isBookmarksOpen
              ? theme.activeButton
              : "",
            marginLeft: "0.25em",
            marginTop: "0.5em",
          }}
        >
          <BookBookmarkIcon size={40} strokeWidth={2} color={theme.iconColor} />
        </IconButton>
      </div>
      <InReaderTocDrawer handleGoToToc={handleToGoToc} toc={toc} />
      <InReaderBookmarksDrawer
        readerRef={readerRef}
        handleGoToBookmark={handleGoToBookmark}
      />
    </div>
  );
};
