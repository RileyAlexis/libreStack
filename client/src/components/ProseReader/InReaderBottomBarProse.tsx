import { useId } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { BookType } from "@/types/BookType";
import type { AppDispatch } from "@/redux/store";
import type { LibreRootState } from "@/types/LibreRootState";

// Actions
import {
  setReadingLocation,
  addLocationStack,
  removeMostRecentStack,
  clearLocationStack,
} from "@/redux/reducers/LocationStackReducer";
import {
  closeBookmarkDrawer,
  closeTocDrawer,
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
  Menu,
  MenuItem,
  Divider,
} from "@mui/material";
import {
  BookBookmarkIcon,
  PanelLeftOpenIcon,
  StepBackIcon,
  EraserIcon,
  LayersIcon,
} from "lucide-react";
import { themeByReadingTheme } from "./themeByReadingTheme";
import { iconMargin, iconSize, iconStrokeWidth } from "./readerConstants";

// Components
import { InReaderTocDrawer } from "./InReaderTocDrawer";
import { InReaderBookmarksDrawer } from "./InReaderBookmarksDrawer";

import "./InReaderBottomBarProse.css";
import { useState } from "react";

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
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const isNavStackOpen = Boolean(anchorEl);
  const navStackId = useId();
  const buttonId = `${navStackId}-button`;
  const menuId = `${navStackId}-menu`;
  const locationStack = useSelector(
    (state: LibreRootState) => state.locationStack,
  );
  const readerUiDrawers = useSelector(
    (state: LibreRootState) => state.readerUiDrawers,
  );
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const theme = themeByReadingTheme[appSettings.readingTheme];
  const dispatch = useDispatch<AppDispatch>();

  const handleOpenDrawer = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(toggleTocDrawer());
    if (isSmallScreen) {
      dispatch(closeBookmarkDrawer());
    }
  };

  const handleOpenBookmarks = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(toggleBookmarkDrawer());
    if (isSmallScreen) {
      dispatch(closeTocDrawer());
    }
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
    setAnchorEl(null);
    dispatch(removeMostRecentStack());
    handleNavigate(href);
  };

  const handleNavigateToOriginal = (href: string) => {
    setAnchorEl(null);
    handleNavigate(href);
    handleResetStack();
  };

  const handleResetStack = () => {
    setAnchorEl(null);
    dispatch(clearLocationStack());
  };

  const handleOpenNavStack = (e: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(e.currentTarget);
  };

  const handleCloseNavStack = () => {
    setAnchorEl(null);
  };

  return (
    <div className={`inReaderBottomBar ${isMenuShowing ? "isVisible" : ""}`}>
      <div className="inReaderBottomBarContent">
        <IconButton
          onClick={(e) => handleOpenDrawer(e)}
          aria-label="Open Spine"
          style={{
            background: readerUiDrawers.isTocOpen ? theme.activeButton : "",
            marginTop: iconMargin,
            marginBottom: iconMargin,
            marginLeft: iconMargin,
          }}
        >
          <PanelLeftOpenIcon
            size={iconSize}
            strokeWidth={iconStrokeWidth}
            color={theme.iconColor}
          />
        </IconButton>
        <div className="inReaderBottomBarContainer">
          <div className="inReaderBottomBarText">
            {!isSmallScreen && (
              <div className="inReaderBottomBarProgress">
                <Typography
                  style={{
                    color: theme.lightText,
                    fontFamily: appSettings.readingFont.value,
                    fontSize: `${localSettings.readingFontSize}px`,
                  }}
                >
                  {bookInfo.chapterPage} of {bookInfo.chapterPages} in chapter
                </Typography>
                {!isCalculatingTotalPages && (
                  <Typography
                    style={{
                      color: theme.lightText,
                      fontFamily: appSettings.readingFont.value,
                      fontSize: `${localSettings.readingFontSize}px`,
                    }}
                  >
                    {currentPage} of {totalPages} in Book
                  </Typography>
                )}
                {isCalculatingTotalPages && <CircularProgress size={18} />}
              </div>
            )}
            {!isSmallScreen && (
              <div className="inReaderBottomBarInfo">
                <Typography
                  style={{
                    color: theme.lightText,
                    fontFamily: appSettings.readingFont.value,
                    fontSize: `${localSettings.readingFontSize}px`,
                  }}
                >
                  {book?.title}
                </Typography>
              </div>
            )}

            {isSmallScreen && (
              <div className="inReaderBottomBarProgress">
                <Typography
                  // variant="caption"
                  style={{
                    color: theme.lightText,
                    fontFamily: appSettings.readingFont.value,
                    fontSize: `${localSettings.readingFontSize}px`,
                  }}
                >
                  ch:{bookInfo.chapterPage}/{bookInfo.chapterPages}
                </Typography>
                {!isCalculatingTotalPages && (
                  <Typography
                    // variant="caption"
                    style={{
                      color: theme.lightText,
                      fontFamily: appSettings.readingFont.value,
                      fontSize: `${localSettings.readingFontSize}px`,
                    }}
                  >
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
            {!isSmallScreen && (
              <>
                <Button
                  size="small"
                  startIcon={
                    <StepBackIcon size={iconSize} color={theme.iconColor} />
                  }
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
                    <EraserIcon
                      size={iconSize}
                      strokeWidth={iconStrokeWidth}
                      color={theme.iconColor}
                    />
                  </IconButton>
                </Tooltip>
              </>
            )}
            {isSmallScreen && (
              <>
                <IconButton
                  onClick={handleOpenNavStack}
                  id={buttonId}
                  style={{
                    background: isNavStackOpen ? theme.activeButton : "",
                    marginTop: iconMargin,
                    marginBottom: iconMargin,
                    marginLeft: iconMargin,
                  }}
                >
                  <LayersIcon size={iconSize} color={theme.iconColor} />
                </IconButton>
                <Menu
                  id={menuId}
                  anchorEl={anchorEl}
                  open={isNavStackOpen}
                  onClose={handleCloseNavStack}
                  // anchorPosition={{ top: -50, left: 0 }}
                  anchorOrigin={{
                    vertical: "top",
                    horizontal: "left",
                  }}
                  transformOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                  }}
                  slotProps={{
                    list: {
                      "aria-labelledby": buttonId,
                    },
                  }}
                >
                  <MenuItem
                    onClick={() =>
                      handleNavigateToOriginal(
                        locationStack.stack.at(-2)?.cfiLocation ??
                          locationStack.readingCfiLocation,
                      )
                    }
                  >
                    Original Reading Position
                  </MenuItem>
                  <Divider />
                  <MenuItem onClick={handleResetStack}>Clear Stack</MenuItem>
                  <Divider />
                  {locationStack.stack.map((item) => (
                    <MenuItem
                      onClick={() => handleNavigateBack(item.cfiLocation)}
                    >
                      <Typography variant="caption">{item.title}</Typography>
                    </MenuItem>
                  ))}
                </Menu>
              </>
            )}
          </div>
        </div>
        <IconButton
          onClick={(e) => handleOpenBookmarks(e)}
          aria-label="Open Bookmakrs"
          style={{
            background: readerUiDrawers.isBookmarksOpen
              ? theme.activeButton
              : "",
            marginTop: iconMargin,
            marginBottom: iconMargin,
            marginRight: iconMargin,
          }}
        >
          <BookBookmarkIcon
            size={iconSize}
            strokeWidth={iconStrokeWidth}
            color={theme.iconColor}
          />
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
