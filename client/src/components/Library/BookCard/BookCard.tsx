import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { useNavigate } from "react-router";
import type { AppDispatch } from "@/redux/store";

// State
import { useDispatch, useSelector } from "react-redux";
import { selectBook, unSelectBook } from "@/redux/reducers/SelectedReducer";
import type { BookType } from "@/types/BookType";
import type { LibreRootState } from "@/types/LibreRootState";
import {
  getOfflineEpub,
  selectDownloadStatus,
} from "@/redux/reducers/DownloadReducer";
import { downloadBook } from "@/redux/reducers/DownloadReducer";
import { runSnack } from "@/redux/reducers/SnackReducer";

// UI
import {
  IconButton,
  Tooltip,
  CircularProgress,
  Typography,
} from "@mui/material";
import { CircleCheckBig, CloudDownload, CloudAlert } from "lucide-react";

import "./BookCard.css";
import { BookControlsTopBar } from "./BookControlsTopBar";
import { api } from "@/utils/api";
import type { CoverSizes } from "@/types/LocalSettingsType";

interface BookCardProps {
  book: BookType;
}

const MAX_COUNT = 2_500_000;
const MAX_THICKNESS = 18;
const FONT_SCALES = { xs: 0.2, s: 0.6, m: 1, lg: 1.3, xl: 1.4 };
const MIN_ICON_SIZE = 16;
const BOTTOM_CONTROLS_POSITION = { xs: -8, s: -8, m: -4, lg: 0, xl: 0 };

const getFontScale = (scale: CoverSizes) => {
  return FONT_SCALES[scale];
};

const getBookThickness = (count: number) => {
  const ratio = Math.min(Math.max(count, 0) / MAX_COUNT, 1);
  return MAX_THICKNESS * Math.pow(ratio, 0.6);
};

export const BookCard: React.FC<BookCardProps> = ({ book }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const selections = useSelector((state: LibreRootState) => state.selections);
  const isSelected = selections.selectedBooks.includes(book.id);
  const authStatus = useSelector(
    (state: LibreRootState) => state.auth.authStatus,
  );
  const [isHovering, setIsHovering] = useState(false);
  const [cardScale, setCardScale] = useState(
    getFontScale(localSettings.libraryCoverSize.selected),
  );
  const thickness = getBookThickness(book.characterCount);

  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didLongPress = useRef(false);
  const downloadStatus = useSelector(selectDownloadStatus(String(book.id)));

  useLayoutEffect(() => {
    setCardScale(getFontScale(localSettings.libraryCoverSize.selected));
  }, [localSettings.libraryCoverSize.selected]);

  function getFileName(header?: string): string | null {
    if (!header) return null;
    const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
    if (star) return decodeURIComponent(star[1]);
    const plain = /filename="?([^";]+)"?/i.exec(header);
    return plain ? plain[1] : null;
  }

  async function openInExternalApp(id: string) {
    const offline = await getOfflineEpub(id);

    let data: ArrayBuffer;
    let filename: string | null = null;

    if (offline) {
      data = offline;
    } else {
      const res = await api.get(`/Book/downloadBookEntry?id=${id}`, {
        responseType: "arraybuffer",
      });
      data = res.data;
      filename = getFileName(res.headers["content-disposition"]);
    }

    const file = new File([data], filename ?? `book-${id}`, {
      type: "application/octet-stream",
    });

    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: file.name });
    } else {
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(url);
    }
  }

  const handleReadBook = (book: BookType) => {
    if (authStatus === "offline" && downloadStatus !== "downloaded") {
      dispatch(
        runSnack({
          isOpen: true,
          severity: "error",
          description:
            "LibreStack is in offline mode and this book has not been downloaded",
        }),
      );
      return;
    }
    if (book.format === "Epub" || book.format === "Cbz") {
      if (localSettings.useEpubJs) {
        navigate(`/reader/${book.id}`);
      } else if (!localSettings.useEpubJs) navigate(`/proseReader/${book.id}`);
    } else {
      openInExternalApp(String(book.id));
    }
  };

  const handleSelectBook = (bookId: number) => {
    if (authStatus !== "authenticated") {
      dispatch(
        runSnack({
          isOpen: true,
          severity: "error",
          description:
            "LibreStack is in Offline mode and cannot modify books at this time",
        }),
      );
      return;
    }
    dispatch(selectBook(bookId));
  };

  const handleUnselectBook = (bookId: number) => {
    dispatch(unSelectBook(bookId));
  };

  const handleDownloadBook = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    dispatch(downloadBook(String(book.id)));
  };

  const isInSelectionZone = (e: React.MouseEvent | React.TouchEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const zoneSize = localSettings.libraryCoverSize.width * 0.25;
    return clientX - rect.left < zoneSize && clientY - rect.top < zoneSize;
  };

  const handlePressStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isInSelectionZone(e)) return;
    didLongPress.current = false;
    longPressTimer.current = setTimeout(() => {
      didLongPress.current = true;
      if (isSelected) {
        handleUnselectBook(book.id);
      } else {
        handleSelectBook(book.id);
      }
    }, 500);
  };

  const handlePressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleTap = () => {
    if (!didLongPress.current) {
      handleReadBook(book);
    }
  };

  return (
    <div
      className={`bookCardContainer ${isSelected ? "selected" : ""} ${book.isShared ? "shared" : ""}`}
      style={{
        width: localSettings.libraryCoverSize.width,
        height: localSettings.libraryCoverSize.height,
      }}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => {
        setIsHovering(false);
        handlePressEnd();
      }}
      onMouseUp={handlePressEnd}
      onMouseDown={(e) => handlePressStart(e)}
      onTouchStart={(e) => {
        e.preventDefault();
        handlePressStart(e);
      }}
      onTouchEnd={handlePressEnd}
      onTouchMove={handlePressEnd}
      onClick={handleTap}
      aria-label={book.title}
    >
      <BookControlsTopBar
        isHovering={isHovering}
        handleSelectBook={handleSelectBook}
        handleUnselectBook={handleUnselectBook}
        book={book}
      />

      <div
        className={`bookCover ${isSelected ? "selected" : ""} ${isHovering ? "isHovering" : ""}`}
      >
        <div style={{ position: "absolute", top: "8px" }}></div>
        <div
          className="coverImage"
          style={
            {
              "--t": `${thickness.toFixed(1)}px`,
            } as React.CSSProperties
          }
        >
          <img
            src={`data:${book.contentType};base64,${book.coverImage}`}
            alt={book.title}
          />
        </div>

        <div
          className="bookControlsBottomRow"
          style={{
            bottom:
              BOTTOM_CONTROLS_POSITION[localSettings.libraryCoverSize.selected],
          }}
        >
          <div className="bookControlsIsRead">
            {book.readingProgress?.isComplete && (
              <Tooltip title="Read">
                <CircleCheckBig
                  color="green"
                  size={Math.max(MIN_ICON_SIZE, 24 * cardScale)}
                />
              </Tooltip>
            )}
          </div>

          {book.readingProgress?.percentComplete > 0 &&
            localSettings.libraryCoverSize.selected !== "xs" && (
              <div className="bookControlsCompletion">
                <Typography
                  variant="caption"
                  sx={{ fontSize: `${cardScale}em` }}
                >
                  {book.readingProgress?.percentComplete}%
                </Typography>
              </div>
            )}
          <div className="downloadIconContainer">
            {downloadStatus === "not-downloaded" && (
              <IconButton
                className="rounded-full"
                onClick={(e) => handleDownloadBook(e)}
                disabled={authStatus !== "authenticated"}
              >
                <CloudDownload size={Math.max(MIN_ICON_SIZE, 24 * cardScale)} />
              </IconButton>
            )}
            {downloadStatus === "downloading" && <CircularProgress />}
            {downloadStatus === "error" && <CloudAlert />}
          </div>
        </div>
      </div>
    </div>
  );
};
