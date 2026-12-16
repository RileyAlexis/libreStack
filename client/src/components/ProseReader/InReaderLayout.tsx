import type { LibreRootState } from "@/types/LibreRootState";
import { createPortal } from "react-dom";
import { useSelector, useDispatch } from "react-redux";
import type { AppDispatch } from "@/redux/store";
import { useRef, useState, useEffect, type CSSProperties } from "react";

// Redux Actions
import {
  setKeepAwakeTimer,
  setLineHeight,
  setReadingFontSize,
  setLetterSpacing,
  setWordSpacing,
  setJustification,
  setReadingMarginsProse,
} from "@/redux/reducers/LocalSettingsReducer";
import {
  setSpread,
  setReadingTheme,
  setReadingFont,
} from "@/redux/reducers/AppSettingsReducer";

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
  Box,
} from "@mui/material";
import type { NumberField } from "@base-ui/react/number-field";
import { NumberSpinner } from "../UI/NumberSpinner";
import { themeByReadingTheme } from "./themeByReadingTheme";

import {
  ListChevronsDownUp,
  ListChevronsUpDown,
  ChevronDown,
  ChevronRight,
  TextAlignStart,
  TextAlignJustify,
  TextAlignEnd,
  MinusIcon,
  PlusIcon,
} from "lucide-react";
import type { SelectChangeEvent } from "@mui/material";

import type { ReadingMarginsProse } from "@/types/LocalSettingsType";
import type { ReadingThemeType, SpreadType } from "@/types/AppSettings";

// Constants
import { availableReadingFonts } from "./availableReadingFonts";
import { availableReadingThemes } from "./availableReadingThemes";

import "./InReaderLayout.css";
import { closeReaderLayoutDrawer } from "@/redux/reducers/ReaderUiDrawers";

const SWIPE_THRESHOLD = 60;

export const InReaderLayout: React.FC = () => {
  const mountNode = document.body;
  const minMargin = 0.1;
  const maxMargin = 6;
  const contentRef = useRef<HTMLDivElement>(null);
  const dispatch = useDispatch<AppDispatch>();
  const readerUiDrawers = useSelector(
    (state: LibreRootState) => state.readerUiDrawers,
  );
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );

  const [margins, setMargins] = useState<ReadingMarginsProse>(
    localSettings.readingMarginsProse,
  );
  const [isMarginsOpen, setIsMarginsOpen] = useState<boolean>(false);
  const theme = themeByReadingTheme[appSettings.readingTheme];

  const [activeSetting, setActiveSetting] = useState<string | null>(null);
  const previewTimer = useRef<number | undefined>(undefined);

  const preview = (id: string) => {
    setActiveSetting(id);
    window.clearTimeout(previewTimer.current);
    previewTimer.current = window.setTimeout(
      () => setActiveSetting(null),
      1500,
    );
  };

  const previewProps = (id: string) => ({
    className: `inReaderSettingsCard ${activeSetting === id ? "isActive" : ""}`,
    onClick: () => preview(id),
    onKeyDown: () => preview(id),
  });

  const menuProps = {
    slotProps: {
      paper: {
        sx: {
          color: theme.lightText,
          background: theme.readerBackground,
          "& .MuiMenuItem-root.Mui-selected, & .MuiMenuItem-root.Mui-selected:hover, & .MuiMenuItem-root.Mui-selected.Mui-focusVisible":
            {
              backgroundColor: "transparent",
              boxShadow: `inset 0 0 0 2px ${theme.borderRingColor}`,
            },
        },
      },
    },
  };

  const spinnerSx = {
    "& .MuiFormLabel-root": { color: theme.lightText },
    "& .MuiFormControl-root .MuiButton-root.MuiButton-root": {
      color: theme.iconColor,
      borderColor: theme.borderRingColor,
      backgroundColor: "transparent",
      "&.Mui-disabled": { opacity: 0.4 },
    },
    "& .MuiInputBase-root": { color: theme.lightText },
    "& .MuiFormControl-root .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline":
      {
        borderColor: theme.borderRingColor,
      },
  };

  const cardStyle: CSSProperties = {
    background: theme.readerBackground,
    border: `2px solid ${theme.borderRingColor}`,
    color: theme.lightText,
  };

  const fontStyle: CSSProperties = {
    fontFamily: appSettings.readingFont.value,
  };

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

    if (dy < -SWIPE_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
      dispatch(closeReaderLayoutDrawer());
    }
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
    if (readerUiDrawers.isReaderLayoutOpen) {
      contentRef.current?.scrollTo({ top: 0 });
    }
  }, [readerUiDrawers.isReaderLayoutOpen]);

  return createPortal(
    <div
      className={`inReaderLayoutContainer ${readerUiDrawers.isReaderLayoutOpen ? "isVisible" : ""} ${activeSetting ? "isPreviewing" : ""}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="inReaderLayoutContent" ref={contentRef}>
        <div {...previewProps("fontSize")} style={cardStyle}>
          <Typography variant="h6" style={fontStyle}>
            Font Size
          </Typography>
          <ButtonGroup variant="text" sx={{ marginRight: "0.45em" }}>
            <Button
              onClick={() =>
                dispatch(setReadingFontSize(localSettings.readingFontSize - 1))
              }
              aria-label="Decrease Font Size"
            >
              <Typography variant="button" style={fontStyle}>
                A
              </Typography>
            </Button>
            <Button
              onClick={() =>
                dispatch(setReadingFontSize(localSettings.readingFontSize + 1))
              }
              aria-label="Increase Font Size"
            >
              <Typography variant="h5" style={fontStyle}>
                A
              </Typography>
            </Button>
          </ButtonGroup>
        </div>
        <div {...previewProps("lineHeight")} style={cardStyle}>
          {/* Line Height */}
          <Typography variant="h6" style={fontStyle}>
            Line Height
          </Typography>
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
        <div className="inReaderSettingsCard" style={cardStyle}>
          <Typography variant="h6" style={fontStyle}>
            Font
          </Typography>
          <FormControl>
            <Select
              id="readingFontSelector"
              variant="standard"
              value={appSettings.readingFont.value}
              label="Font"
              onChange={handleReadingFontSelect}
              MenuProps={menuProps}
              sx={{
                color: theme.lightText,
                "& .MuiSelect-icon": { color: theme.iconColor },
              }}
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
        <div className="inReaderSettingsCard" style={cardStyle}>
          <Typography variant="h6" style={fontStyle}>
            Theme
          </Typography>
          <FormControl>
            <Select
              id="readingThemeSelector"
              variant="standard"
              value={appSettings.readingTheme}
              label="Font"
              onChange={handleChangeTheme}
              MenuProps={menuProps}
              sx={{
                color: theme.lightText,
                "& .MuiSelect-icon": { color: theme.iconColor },
              }}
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
        <div className="inReaderSettingsCard" style={cardStyle}>
          <Typography variant="h6" style={fontStyle}>
            Spread
          </Typography>
          <FormControl>
            <Select
              id="readingSpreadSelector"
              variant="standard"
              value={appSettings.spread}
              label="Font"
              onChange={handleChangeSpread}
              MenuProps={menuProps}
              sx={{
                color: theme.lightText,
                "& .MuiSelect-icon": { color: theme.iconColor },
              }}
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
          className={`inReaderSettingsCard ${activeSetting === "margins" ? "isActive" : ""}`}
          style={cardStyle}
          onClick={handleOpenMargins}
        >
          <Typography variant="h6" style={fontStyle}>
            Margins
          </Typography>
          <div className="collapseCardOuter">
            <div className="collapseCardInner">
              <Button onClick={() => setIsMarginsOpen(!isMarginsOpen)}>
                {isMarginsOpen ? (
                  <ChevronDown size={24} />
                ) : (
                  <ChevronRight size={24} />
                )}
              </Button>
              <Typography variant="body1" style={fontStyle}>
                Vertical:{" "}
                {localSettings.readingMarginsProse.vertical.toFixed(1)} |
                Horizontal:{" "}
                {localSettings.readingMarginsProse.horizontal.toFixed(1)}
              </Typography>
            </div>
            {isMarginsOpen && (
              <Collapse in={isMarginsOpen}>
                <Box
                  className="collapseCardOpen"
                  sx={spinnerSx}
                  onClickCapture={() => preview("margins")}
                  onKeyDown={() => preview("margins")}
                >
                  <div className="marginBox">
                    <NumberSpinner
                      label="Vertical"
                      min={minMargin}
                      max={maxMargin}
                      size="small"
                      defaultValue={localSettings.readingMarginsProse.vertical}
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
                </Box>
              </Collapse>
            )}
          </div>
        </div>
        <div className="inReaderSettingsCard" style={cardStyle}>
          <Typography variant="h6" style={fontStyle}>
            Keep Awake
          </Typography>
          <div className="marginBox">
            <TextField
              size="small"
              label="Minutes"
              value={Number(localSettings.keepAwake)}
              onChange={(e) => handleSetKeepAwakeTimer(Number(e.target.value))}
              sx={{
                "& .MuiInputBase-input": { color: theme.lightText },
                "& .MuiInputLabel-root, & .MuiInputLabel-root.Mui-focused": {
                  color: theme.lightText,
                },
                "& .MuiOutlinedInput-root": {
                  "& fieldset, &:hover fieldset, &.Mui-focused fieldset": {
                    borderColor: theme.borderRingColor,
                  },
                },
              }}
            />
          </div>
        </div>
        <div className="inReaderSettingsCard" style={cardStyle}>
          <Typography variant="h6" style={fontStyle}>
            Justification
          </Typography>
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
        <div {...previewProps("wordSpacing")} style={cardStyle}>
          <Typography variant="h6" style={fontStyle}>
            Word Spacing
          </Typography>

          <div className="marginBox">
            <IconButton
              onClick={handleDecreaseWordSpacing}
              disabled={Number(localSettings.wordSpacing) <= -0.2}
            >
              <MinusIcon size={24} color={theme.iconColor} />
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
                sx={{
                  "& .MuiInputBase-input": { color: theme.lightText },
                  "& .MuiInputLabel-root, & .MuiInputLabel-root.Mui-focused": {
                    color: theme.lightText,
                  },
                  "& .MuiOutlinedInput-root": {
                    "& fieldset, &:hover fieldset, &.Mui-focused fieldset": {
                      borderColor: theme.borderRingColor,
                    },
                  },
                }}
              />
            )}
            <IconButton
              onClick={handleIncreaseWordSpacing}
              disabled={Number(localSettings.wordSpacing) >= 1}
            >
              <PlusIcon size={24} color={theme.iconColor} />
            </IconButton>
          </div>
        </div>
        <div {...previewProps("letterSpacing")} style={cardStyle}>
          <Typography variant="h6" style={fontStyle}>
            Letter Spacing
          </Typography>

          <div className="marginBox">
            <IconButton
              onClick={handleDecreaseLetterSpacing}
              disabled={Number(localSettings.letterSpacing) <= -0.1}
            >
              <MinusIcon size={24} color={theme.iconColor} />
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
                sx={{
                  "& .MuiInputBase-input": { color: theme.lightText },
                  "& .MuiInputLabel-root, & .MuiInputLabel-root.Mui-focused": {
                    color: theme.lightText,
                  },
                  "& .MuiOutlinedInput-root": {
                    "& fieldset, &:hover fieldset, &.Mui-focused fieldset": {
                      borderColor: theme.borderRingColor,
                    },
                  },
                }}
              />
            )}
            <IconButton
              onClick={handleIncreaseLetterSpacing}
              disabled={Number(localSettings.letterSpacing) >= 0.5}
            >
              <PlusIcon size={24} color={theme.iconColor} />
            </IconButton>
          </div>
        </div>
      </div>
    </div>,
    mountNode,
  );
};
