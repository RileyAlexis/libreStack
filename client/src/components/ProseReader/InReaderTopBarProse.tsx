import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, useParams } from "react-router";
import type { AppDispatch } from "@/redux/store";
import type { LibreRootState } from "@/types/LibreRootState";
import type { ReadingMarginsType } from "@/types/LocalSettingsType";

import type { ReadingThemeType, SpreadType } from "@/types/AppSettings";

// Actions
import {
  setReadingFont,
  setReadingTheme,
  setSpread,
} from "@/redux/reducers/AppSettingsReducer";
import {
  setReadingMargins,
  toggleSideMarginLink,
  toggleTopMarginLink,
  setKeepAwakeTimer,
  setLineHeight,
  setReadingFontSize,
  setLetterSpacing,
  setWordSpacing,
  setJustification,
} from "@/redux/reducers/LocalSettingsReducer";
import { addBookmark, removeBookmark } from "@/redux/reducers/LibraryReducer";
import { clearLocationStack } from "@/redux/reducers/LocationStackReducer";
import { addBookmarkSyncStack } from "@/redux/reducers/SyncReducer";

// UI
import {
  ButtonGroup,
  Button,
  MenuItem,
  FormControl,
  Select,
  Typography,
  IconButton,
  Collapse,
  TextField,
} from "@mui/material";
import type { NumberField } from "@base-ui/react/number-field";
import { NumberSpinner } from "../UI/NumberSpinner";

import {
  ListChevronsDownUp,
  ListChevronsUpDown,
  BookTypeIcon,
  CircleXIcon,
  BookmarkIcon,
  ChevronDown,
  ChevronRight,
  LinkIcon,
  UnlinkIcon,
  TextAlignStart,
  TextAlignJustify,
  TextAlignEnd,
  MinusIcon,
  PlusIcon,
} from "lucide-react";
import type { SelectChangeEvent } from "@mui/material";

// Constants
import { availableReadingFonts } from "../Reader/AvailableReadingFonts";
import { availableReadingThemes } from "../Reader/AvailableReadingThemes";

import "./InReaderTopBarProse.css";

interface InReaderTopBarProseProps {
  bookInfo: {
    title: string;
    chapterTitle: string;
    chapterPage: number;
    chapterPages: number;
    bookPercent: number;
  };
  progress: string;
}

export const InReaderTopBarProse: React.FC<InReaderTopBarProseProps> = ({
  bookInfo,
  progress,
}) => {
  const { id } = useParams();
  const minMargin = 0.1;
  const maxMargin = 6;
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
  const [margins, setMargins] = useState<ReadingMarginsType>(
    localSettings.readingMargins,
  );
  const bookmarks = useSelector((state: LibreRootState) =>
    state.library.books.find((b) => b.id === Number(id)),
  )?.bookmarks;
  const [isFormattingDialogOpen, setIsFormatDialogOpen] = useState(false);
  const [isMarginsOpen, setIsMarginsOpen] = useState<boolean>(false);
  const isSideMarginLinked = useSelector(
    (state: LibreRootState) => state.localSettings.isSideMarginsLinked,
  );
  const isTopMarginLinked = useSelector(
    (state: LibreRootState) => state.localSettings.isTopMarginsLinked,
  );
  const isCurrentPageBookmarked =
    bookmarks?.some((mark) => mark.cfiLocation === progress) ?? false;

  const handleReadingFontSelect = (event: SelectChangeEvent<string>) => {
    const selected = availableReadingFonts.findLast(
      (font) => font.value === event.target.value,
    );

    if (!selected) {
      console.warn("Selected Font not found", event.target.value);
      return;
    }
    dispatch(setReadingFont(selected));
  };

  const handleChangeTheme = (event: SelectChangeEvent<string>) => {
    dispatch(setReadingTheme(event.target.value as ReadingThemeType));
  };

  const handleChangeSpread = (event: SelectChangeEvent<string>) => {
    dispatch(setSpread(event.target.value as SpreadType));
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
    dispatch(clearLocationStack());
    navigate("/library");
  };

  const handleOpenMargins = () => {
    setIsMarginsOpen(!isMarginsOpen);
  };

  const handleLinkSideMargins = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    dispatch(toggleSideMarginLink());
    setMargins((prev) => ({ ...prev, right: prev.left }));
  };

  const handleLinkTopMargins = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    dispatch(toggleTopMarginLink());
    setMargins((prev) => ({ ...prev, bottom: prev.top }));
  };

  const handleSetMargins = (
    margin: string,
    value: number,
    e: NumberField.Root.ChangeEventDetails,
  ) => {
    if (margin === "top") {
      switch (e.reason) {
        case "increment-press":
          setMargins((prev) => ({ ...prev, top: prev.top + 0.1 }));
          if (isTopMarginLinked)
            setMargins((prev) => ({ ...prev, bottom: prev.bottom + 0.1 }));
          break;
        case "decrement-press":
          setMargins((prev) => ({ ...prev, top: prev.top - 0.1 }));
          if (isTopMarginLinked)
            setMargins((prev) => ({ ...prev, bottom: prev.bottom - 0.1 }));
          break;
        case "input-change":
          setMargins((prev) => ({ ...prev, top: Number(value) }));
          if (isTopMarginLinked)
            setMargins((prev) => ({ ...prev, bottom: Number(value) }));
          break;
        default:
          break;
      }
    }
    if (margin === "bottom") {
      switch (e.reason) {
        case "increment-press":
          setMargins((prev) => ({ ...prev, bottom: prev.bottom + 0.1 }));
          if (isTopMarginLinked)
            setMargins((prev) => ({ ...prev, top: prev.top + 0.1 }));
          break;
        case "decrement-press":
          setMargins((prev) => ({ ...prev, bottom: prev.bottom - 0.1 }));
          if (isTopMarginLinked)
            setMargins((prev) => ({ ...prev, top: prev.top - 0.1 }));
          break;
        case "input-change":
          setMargins((prev) => ({ ...prev, bottom: Number(value) }));
          if (isTopMarginLinked)
            setMargins((prev) => ({ ...prev, top: Number(value) }));
          break;
        default:
          break;
      }
    }

    if (margin === "left") {
      switch (e.reason) {
        case "increment-press":
          setMargins((prev) => ({ ...prev, left: prev.left + 0.1 }));
          if (isSideMarginLinked)
            setMargins((prev) => ({ ...prev, right: prev.right + 0.1 }));
          break;
        case "decrement-press":
          setMargins((prev) => ({ ...prev, left: prev.left - 0.1 }));
          if (isSideMarginLinked)
            setMargins((prev) => ({ ...prev, right: prev.right - 0.1 }));
          break;
        case "input-change":
          setMargins((prev) => ({ ...prev, left: Number(value) }));
          if (isSideMarginLinked)
            setMargins((prev) => ({ ...prev, right: Number(value) }));
          break;
        default:
          break;
      }
    }

    if (margin === "right") {
      switch (e.reason) {
        case "increment-press":
          setMargins((prev) => ({ ...prev, right: prev.right + 0.1 }));
          if (isSideMarginLinked)
            setMargins((prev) => ({ ...prev, left: prev.left + 0.1 }));
          break;
        case "decrement-press":
          setMargins((prev) => ({ ...prev, right: prev.right - 0.1 }));
          if (isSideMarginLinked)
            setMargins((prev) => ({ ...prev, left: prev.left - 0.1 }));
          break;
        case "input-change":
          setMargins((prev) => ({ ...prev, right: Number(value) }));
          if (isSideMarginLinked)
            setMargins((prev) => ({ ...prev, left: Number(value) }));
          break;
        default:
          break;
      }
    }
  };

  const handleSetKeepAwakeTimer = (value: number) => {
    dispatch(setKeepAwakeTimer(value));
  };

  const handleSaveMargins = () => {
    dispatch(setReadingMargins(margins));
  };

  const handleSetJustification = (justification: "left" | "full" | "right") => {
    dispatch(setJustification(justification));
  };

  const handleIncreaseWordSpacing = () => {
    if (localSettings.wordSpacing === "normal") dispatch(setWordSpacing(0.05));
    else if (localSettings.wordSpacing === -0.05)
      dispatch(setWordSpacing("normal"));
    else dispatch(setWordSpacing(localSettings.wordSpacing + 0.05));
  };

  const handleDecreaseWordSpacing = () => {
    if (localSettings.wordSpacing === "normal") dispatch(setWordSpacing(-0.05));
    else if (localSettings.wordSpacing === 0.05)
      dispatch(setWordSpacing("normal"));
    else dispatch(setWordSpacing(localSettings.wordSpacing - 0.05));
  };

  const handleSetWordSpacing = (value: string) => {
    if (Number(value) === 0) {
      dispatch(setWordSpacing("normal"));
    } else dispatch(setWordSpacing(Number(value)));
  };

  const handleIncreaseLetterSpacing = () => {
    if (localSettings.letterSpacing === "normal")
      dispatch(setLetterSpacing(0.01));
    else if (localSettings.letterSpacing === -0.01)
      dispatch(setLetterSpacing("normal"));
    else dispatch(setLetterSpacing(localSettings.letterSpacing + 0.01));
  };

  const handleDecreaseLetterSpacing = () => {
    if (localSettings.letterSpacing === "normal")
      dispatch(setLetterSpacing(-0.01));
    else if (localSettings.letterSpacing === 0.01)
      dispatch(setLetterSpacing("normal"));
    else dispatch(setLetterSpacing(localSettings.letterSpacing - 0.01));
  };

  const handleSetLetterSpacing = (value: string) => {
    if (Number(value) === 0) {
      dispatch(setLetterSpacing("normal"));
    } else dispatch(setLetterSpacing(Number(value)));
  };

  return (
    <div className="inReaderTopBar">
      <div className="inReaderTopBarControlsMobileOuter">
        <div className="inReaderTopBarControlsMobileInner">
          <Button
            variant="text"
            size="small"
            onClick={() => setIsFormatDialogOpen(!isFormattingDialogOpen)}
          >
            <BookTypeIcon size={28} />
          </Button>
          <Typography>{bookInfo.chapterTitle}</Typography>
          <IconButton onClick={handleSetBookmark}>
            {isCurrentPageBookmarked && (
              <BookmarkIcon fill="var(--primary)" stroke="" />
            )}
            {!isCurrentPageBookmarked && <BookmarkIcon />}
          </IconButton>
        </div>
        <IconButton onClick={handleCloseBook}>
          <CircleXIcon />
        </IconButton>
      </div>

      <dialog
        className={`mobileSettingsDialog`}
        open={isFormattingDialogOpen}
        onClose={() => setIsFormatDialogOpen(false)}
      >
        <div className="mobileSettingsControlsContainer">
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
          >
            <Typography variant="h6">Font Size</Typography>
            <ButtonGroup variant="text" sx={{ marginRight: "0.45em" }}>
              <Button
                onClick={() =>
                  dispatch(
                    setReadingFontSize(localSettings.readingFontSize - 1),
                  )
                }
                aria-label="Decrease Font Size"
              >
                <Typography variant="button">A</Typography>
              </Button>
              <Button
                onClick={() =>
                  dispatch(
                    setReadingFontSize(localSettings.readingFontSize + 1),
                  )
                }
                aria-label="Increase Font Size"
              >
                <Typography variant="h5">A</Typography>
              </Button>
            </ButtonGroup>
          </div>
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
          >
            {/* Line Height */}
            <Typography variant="h6">Line Height</Typography>
            <ButtonGroup variant="text" sx={{ marginLeft: "0.45em" }}>
              <Button
                variant="text"
                onClick={() =>
                  dispatch(setLineHeight(localSettings.lineHeight - 0.1))
                }
                aria-label="Decrease Line Spacing"
              >
                <ListChevronsDownUp />
              </Button>

              <Button
                onClick={() =>
                  dispatch(setLineHeight(localSettings.lineHeight + 0.1))
                }
                aria-label="Increase Line Spacing"
              >
                <ListChevronsUpDown />
              </Button>
            </ButtonGroup>
          </div>
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
          >
            <Typography variant="h6">Font</Typography>
            <FormControl>
              <Select
                id="readingFontSelector"
                variant="standard"
                value={appSettings.readingFont.value}
                label="Font"
                onChange={handleReadingFontSelect}
                sx={{ color: "var(--lightText)" }}
                aria-label="Font Selector"
              >
                {availableReadingFonts.map((item) => (
                  <MenuItem
                    key={item.label}
                    value={item.value}
                    aria-label={item.label}
                  >
                    {item.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
          >
            <Typography variant="h6">Theme</Typography>
            <FormControl>
              <Select
                id="readingThemeSelector"
                variant="standard"
                value={appSettings.readingTheme}
                label="Font"
                onChange={handleChangeTheme}
                sx={{ color: "var(--lightText)" }}
                aria-label="Theme Selector"
              >
                {availableReadingThemes.map((item) => (
                  <MenuItem key={item} value={item} aria-label={item}>
                    {item}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
          >
            <Typography variant="h6">Spread</Typography>
            <FormControl>
              <Select
                id="readingSpreadSelector"
                variant="standard"
                value={appSettings.spread}
                label="Font"
                onChange={handleChangeSpread}
                sx={{ color: "var(--lightText)" }}
                aria-label="Spread Selector"
              >
                <MenuItem value="none" aria-label="Single">
                  Single
                </MenuItem>
                <MenuItem value="auto" aria-label="Auto">
                  Auto
                </MenuItem>
              </Select>
            </FormControl>
          </div>
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
            onClick={handleOpenMargins}
          >
            <Typography variant="h6">Margins</Typography>
            <div className="collapseCardOuter">
              <div className="collapseCardInner">
                <Button onClick={() => setIsMarginsOpen(!isMarginsOpen)}>
                  {isMarginsOpen ? (
                    <ChevronDown size={24} />
                  ) : (
                    <ChevronRight size={24} />
                  )}
                </Button>
                <Typography variant="body1">
                  Top: {localSettings.readingMargins.top.toFixed(1)} | Bottom:{" "}
                  {localSettings.readingMargins.bottom.toFixed(1)} | Left:{" "}
                  {localSettings.readingMargins.left.toFixed(1)} | Right:{" "}
                  {localSettings.readingMargins.right.toFixed(1)}
                </Typography>
              </div>
              {isMarginsOpen && (
                <Collapse in={isMarginsOpen}>
                  <div className="collapseCardOpen">
                    <div className="marginBox">
                      <NumberSpinner
                        label="Top"
                        min={minMargin}
                        max={maxMargin}
                        size="small"
                        defaultValue={localSettings.readingMargins.top}
                        value={margins?.top}
                        onValueChange={(
                          value,
                          e: NumberField.Root.ChangeEventDetails,
                        ) => {
                          handleSetMargins("top", Number(value), e);
                        }}
                        onValueCommitted={handleSaveMargins}
                      />
                      <IconButton
                        style={{ marginTop: "1em" }}
                        onClick={handleLinkTopMargins}
                      >
                        {isTopMarginLinked && <LinkIcon size={18} />}
                        {!isTopMarginLinked && <UnlinkIcon size={18} />}
                      </IconButton>

                      <NumberSpinner
                        label="Bottom"
                        min={minMargin}
                        max={maxMargin}
                        size="small"
                        defaultValue={localSettings.readingMargins.bottom}
                        value={margins?.bottom}
                        onValueChange={(
                          value,
                          e: NumberField.Root.ChangeEventDetails,
                        ) => {
                          handleSetMargins("bottom", Number(value), e);
                        }}
                        onValueCommitted={handleSaveMargins}
                      />
                    </div>
                    <div className="marginBox">
                      <NumberSpinner
                        label="Left"
                        min={minMargin}
                        max={maxMargin}
                        size="small"
                        defaultValue={localSettings.readingMargins.left}
                        value={margins?.left}
                        onValueChange={(
                          value,
                          e: NumberField.Root.ChangeEventDetails,
                        ) => {
                          handleSetMargins("left", Number(value), e);
                        }}
                        onValueCommitted={handleSaveMargins}
                      />

                      <IconButton
                        style={{ marginTop: "1em" }}
                        onClick={handleLinkSideMargins}
                      >
                        {isSideMarginLinked && <LinkIcon size={18} />}
                        {!isSideMarginLinked && <UnlinkIcon size={18} />}
                      </IconButton>

                      <NumberSpinner
                        label="Right"
                        min={minMargin}
                        max={maxMargin}
                        size="small"
                        defaultValue={localSettings.readingMargins.right}
                        value={margins?.right}
                        onValueChange={(
                          value,
                          e: NumberField.Root.ChangeEventDetails,
                        ) => {
                          handleSetMargins("right", Number(value), e);
                        }}
                        onValueCommitted={handleSaveMargins}
                      />
                    </div>
                  </div>
                </Collapse>
              )}
            </div>
          </div>
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
          >
            <Typography variant="h6">Keep Awake</Typography>
            <div className="marginBox">
              <TextField
                size="small"
                label="Minutes"
                value={Number(localSettings.keepAwake)}
                onChange={(e) =>
                  handleSetKeepAwakeTimer(Number(e.target.value))
                }
              />
            </div>
          </div>
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
          >
            <Typography variant="h6">Justification</Typography>
            <ButtonGroup variant="text" sx={{ marginRight: "0.45em" }}>
              <Button onClick={() => handleSetJustification("left")}>
                <TextAlignStart />
              </Button>
              <Button onClick={() => handleSetJustification("full")}>
                <TextAlignJustify />
              </Button>
              <Button onClick={() => handleSetJustification("right")}>
                <TextAlignEnd />
              </Button>
            </ButtonGroup>
          </div>
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
          >
            <Typography variant="h6">Word Spacing</Typography>

            <div className="marginBox">
              <IconButton
                onClick={handleDecreaseWordSpacing}
                disabled={Number(localSettings.wordSpacing) <= -0.2}
              >
                <MinusIcon size={24} />
              </IconButton>
              {localSettings.wordSpacing === "normal" && (
                <Button variant="text">Normal</Button>
              )}
              {localSettings.wordSpacing !== "normal" && (
                <TextField
                  size="small"
                  label="Word Spacing"
                  value={Number(localSettings.wordSpacing)}
                  onChange={(e) => handleSetWordSpacing(e.target.value)}
                />
              )}
              <IconButton
                onClick={handleIncreaseWordSpacing}
                disabled={Number(localSettings.wordSpacing) >= 1}
              >
                <PlusIcon size={24} />
              </IconButton>
            </div>
          </div>
          <div
            className={`mobileSettingsCard readerTheme-${appSettings.readingTheme}`}
          >
            <Typography variant="h6">Letter Spacing</Typography>

            <div className="marginBox">
              <IconButton
                onClick={handleDecreaseLetterSpacing}
                disabled={Number(localSettings.letterSpacing) <= -0.1}
              >
                <MinusIcon size={24} />
              </IconButton>
              {localSettings.letterSpacing === "normal" && (
                <Button variant="text">Normal</Button>
              )}
              {localSettings.letterSpacing !== "normal" && (
                <TextField
                  size="small"
                  label="Letter Spacing"
                  value={Number(localSettings.letterSpacing)}
                  onChange={(e) => handleSetLetterSpacing(e.target.value)}
                />
              )}
              <IconButton
                onClick={handleIncreaseLetterSpacing}
                disabled={Number(localSettings.letterSpacing) >= 0.5}
              >
                <PlusIcon size={24} />
              </IconButton>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
};
