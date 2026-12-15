import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, useParams } from "react-router";
import type { AppDispatch } from "@/redux/store";
import type { LibreRootState } from "@/types/LibreRootState";
import type { ReadingMarginsProse } from "@/types/LocalSettingsType";

import type { ReadingThemeType, SpreadType } from "@/types/AppSettings";

// Actions
import {
  setReadingFont,
  setReadingTheme,
  setSpread,
} from "@/redux/reducers/AppSettingsReducer";
import {
  setKeepAwakeTimer,
  setLineHeight,
  setReadingFontSize,
  setLetterSpacing,
  setWordSpacing,
  setJustification,
  setReadingMarginsProse,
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
  type CustomProseTheme,
  readerThemeLight,
  readerThemeDark,
  readerThemeMediumDark,
  readerThemeMediumLight,
  readerThemePaper,
} from "./customThemes";

import {
  ListChevronsDownUp,
  ListChevronsUpDown,
  BookTypeIcon,
  CircleXIcon,
  BookmarkIcon,
  ChevronDown,
  ChevronRight,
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
import {
  closeBookmarkDrawer,
  closeTocDrawer,
} from "@/redux/reducers/ReaderUiDrawers";

const themeByReadingTheme: Record<ReadingThemeType, CustomProseTheme> = {
  light: readerThemeLight,
  dark: readerThemeDark,
  paper: readerThemePaper,
  "medium-dark": readerThemeMediumDark,
  "medium-light": readerThemeMediumLight,
};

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
  const [margins, setMargins] = useState<ReadingMarginsProse>(
    localSettings.readingMarginsProse,
  );
  const bookmarks = useSelector((state: LibreRootState) =>
    state.library.books.find((b) => b.id === Number(id)),
  )?.bookmarks;
  const [isFormattingDialogOpen, setIsFormatDialogOpen] = useState(false);
  const [isMarginsOpen, setIsMarginsOpen] = useState<boolean>(false);
  const theme = themeByReadingTheme[appSettings.readingTheme];

  const isCurrentPageBookmarked =
    bookmarks?.some((mark) => mark.cfiLocation === progress) ?? false;

  const handleOpenFormatDialog = () => {
    setIsFormatDialogOpen(!isFormattingDialogOpen);
  };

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
    dispatch(closeTocDrawer());
    dispatch(closeBookmarkDrawer());
    dispatch(clearLocationStack());
    navigate("/library");
  };

  const handleOpenMargins = () => {
    setIsMarginsOpen(!isMarginsOpen);
  };

  const handleSetMargins = (
    margin: string,
    value: number,
    e: NumberField.Root.ChangeEventDetails,
  ) => {
    if (margin === "vertical") {
      switch (e.reason) {
        case "increment-press":
          setMargins((prev) => ({ ...prev, vertical: prev.vertical + 0.1 }));
          break;
        case "decrement-press":
          setMargins((prev) => ({ ...prev, vertical: prev.vertical - 0.1 }));
          break;
        case "input-change":
          setMargins((prev) => ({ ...prev, vertical: Number(value) }));
          break;
        default:
          break;
      }
    }
    if (margin === "horizontal") {
      switch (e.reason) {
        case "increment-press":
          setMargins((prev) => ({
            ...prev,
            horizontal: prev.horizontal + 0.1,
          }));

          break;
        case "decrement-press":
          setMargins((prev) => ({
            ...prev,
            horizontal: prev.horizontal - 0.1,
          }));

          break;
        case "input-change":
          setMargins((prev) => ({ ...prev, horizontal: Number(value) }));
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
    dispatch(setReadingMarginsProse(margins));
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

  useEffect(() => {
    if (isFormattingDialogOpen) setSuppresPageCalc(true);
    else setSuppresPageCalc(false);
  }, [isFormattingDialogOpen]);

  return (
    <div className={`inReaderTopBar ${isMenuShowing ? "isVisible" : ""}`}>
      <div className="inReaderTopBarControlsMobileOuter">
        <div className="inReaderTopBarControlsMobileInner">
          <IconButton
            onClick={handleOpenFormatDialog}
            aria-label="Open Formatting Dialog"
            style={{
              background: isFormattingDialogOpen ? theme.activeButton : "",
              marginLeft: "0.25em",
              marginBottom: "0.5em",
            }}
          >
            <BookTypeIcon size={40} strokeWidth={2} color={theme.iconColor} />
          </IconButton>
          <Typography>{bookInfo.chapterTitle}</Typography>
          <IconButton
            onClick={handleSetBookmark}
            aria-label="Bookmark Page"
            style={{
              marginLeft: "0.25em",
              marginBottom: "0.5em",
            }}
          >
            {isCurrentPageBookmarked && (
              <BookmarkIcon
                fill="var(--primary)"
                stroke=""
                size={40}
                strokeWidth={2}
                color={theme.iconColor}
              />
            )}
            {!isCurrentPageBookmarked && (
              <BookmarkIcon size={40} strokeWidth={2} />
            )}
          </IconButton>
        </div>
        <IconButton
          onClick={handleCloseBook}
          aria-label="Close Book"
          style={{
            marginLeft: "0.25em",
            marginBottom: "0.5em",
          }}
        >
          <CircleXIcon size={40} strokeWidth={2} />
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
                  Vertical:{" "}
                  {localSettings.readingMarginsProse.vertical.toFixed(1)} |
                  Horizontal:{" "}
                  {localSettings.readingMarginsProse.horizontal.toFixed(1)}
                </Typography>
              </div>
              {isMarginsOpen && (
                <Collapse in={isMarginsOpen}>
                  <div className="collapseCardOpen">
                    <div className="marginBox">
                      <NumberSpinner
                        label="Vertical"
                        min={minMargin}
                        max={maxMargin}
                        size="small"
                        defaultValue={
                          localSettings.readingMarginsProse.vertical
                        }
                        value={margins?.vertical}
                        onValueChange={(
                          value,
                          e: NumberField.Root.ChangeEventDetails,
                        ) => {
                          handleSetMargins("vertical", Number(value), e);
                        }}
                        onValueCommitted={handleSaveMargins}
                      />
                    </div>
                    <div className="marginBox">
                      <NumberSpinner
                        label="Horizontal"
                        min={minMargin}
                        max={maxMargin}
                        size="small"
                        defaultValue={
                          localSettings.readingMarginsProse.horizontal
                        }
                        value={margins?.horizontal}
                        onValueChange={(
                          value,
                          e: NumberField.Root.ChangeEventDetails,
                        ) => {
                          handleSetMargins("horizontal", Number(value), e);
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
