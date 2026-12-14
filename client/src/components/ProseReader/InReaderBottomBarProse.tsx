import { useState } from "react";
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

// Components
import { InReaderTocDrawer } from "./InReaderTocDrawer";

import { InReaderBookmarksDrawer } from "./InReaderBookmarksDrawer";
import type { LibreRootState } from "@/types/LibreRootState";

import "./InReaderBottomBarProse.css";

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
  const [isTocOpen, setIsTocOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const locationStack = useSelector(
    (state: LibreRootState) => state.locationStack,
  );
  const dispatch = useDispatch<AppDispatch>();

  const handleOpenDrawer = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsTocOpen(true);
  };

  const handleOpenBookmarks = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsBookmarksOpen(true);
  };

  const handleToGoToc = (title: string, href: string) => {
    const data = readerRef.current?.navigation.getNavigation().anchor?.cfi;
    if (locationStack.readingCfiLocation === "") {
      dispatch(setReadingLocation(data ?? ""));
    } else {
      dispatch(addLocationStack({ title: title, cfiLocation: data ?? "" }));
    }
    readerRef.current?.navigation.goToUrl(`file://${href}`);
    setIsTocOpen(false);
  };

  const handleGoToBookmark = (title: string, href: string) => {
    setIsBookmarksOpen(false);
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
        <Button
          variant="text"
          size="small"
          onClick={(e) => handleOpenDrawer(e)}
          aria-label="Open Spine"
        >
          <PanelLeftOpenIcon size={32} />
        </Button>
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
        <Button
          variant="text"
          size="small"
          onClick={(e) => handleOpenBookmarks(e)}
          aria-label="Open Bookmakrs"
        >
          <BookBookmarkIcon size={32} />
        </Button>
      </div>
      <InReaderTocDrawer
        handleGoToToc={handleToGoToc}
        toc={toc}
        isTocOpen={isTocOpen}
        setIsTocOpen={setIsTocOpen}
      />
      <InReaderBookmarksDrawer
        readerRef={readerRef}
        setIsBookmarksOpen={setIsBookmarksOpen}
        isBookmarksOpen={isBookmarksOpen}
        handleGoToBookmark={handleGoToBookmark}
      />
    </div>
  );
};
