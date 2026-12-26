import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "@/redux/store";
import { api } from "@/utils/api";
import { formatBytes } from "./formatBytes";
// Redeux
import {
  selectBookDownloadedSize,
  deleteDownload,
  selectDownloadStatus,
} from "@/redux/reducers/DownloadReducer";
import { setIsSyncing } from "@/redux/reducers/AppSettingsReducer";
import { runSnack } from "@/redux/reducers/SnackReducer";
import {
  setIsBookDialogOpen,
  setIsComicVineFixMismatchDialogOpen,
  setIsDescDialogOpen,
  setIsFixMismatchDialogOpen,
} from "@/redux/reducers/LibreDialogReducer";
import {
  addToToReadList,
  fetchLibraryData,
  removeFromToReadList,
} from "@/redux/reducers/LibraryReducer";

import type { LibreRootState } from "@/types/LibreRootState";
import type { BookType } from "@/types/BookType";

// UI
import { Circle, CircleCheck, EllipsisIcon, FileTextIcon } from "lucide-react";
import {
  Menu,
  MenuItem,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  Typography,
  DialogActions,
  Button,
} from "@mui/material";

import "./BookCardControlsTopBar.css";
import { useMatch } from "react-router";

interface BookControlsTopBarProps {
  isHovering: boolean;
  handleSelectBook: (bookId: number) => void;
  handleUnselectBook: (bookId: number) => void;
  book: BookType;
}

export const BookControlsTopBar: React.FC<BookControlsTopBarProps> = ({
  isHovering,
  handleSelectBook,
  handleUnselectBook,
  book,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const collectionMatch = useMatch("/collection/:collectionId");
  const isCurrentlyReading = useSelector((state: LibreRootState) => {
    if (!collectionMatch) return false;
    const collectionId = Number(collectionMatch.params.collectionId);
    return state.library.books.some((b) =>
      b.collections.some(
        (c) =>
          c.id === collectionId && c.collectionTitle === "Currently Reading",
      ),
    );
  });
  const [menuAnchorEl, setMenuAnchorEl] = useState<null | HTMLElement>(null);
  const isTouchDevice = /iPad|iPhone|iPod|Android/.test(navigator.userAgent);
  const totalSize = useSelector(selectBookDownloadedSize(book.id));
  const selections = useSelector((state: LibreRootState) => state.selections);
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const isComicVineAvailable = useSelector(
    (state: LibreRootState) => state.readerUiDrawers.isComicVineAvailable,
  );
  const authStatus = useSelector(
    (state: LibreRootState) => state.auth.authStatus,
  );
  const isSelected = selections.selectedBooks.includes(book.id);
  const [isResetProgressDialogOpen, setIsResetProgressDialogOpen] =
    useState(false);
  const [isRemoveFromSeriesDialogOpen, setIsRemoveFromSeriesDialogOpen] =
    useState(false);
  const downloadStatus = useSelector(selectDownloadStatus(String(book.id)));

  const handleMarkComplete = (bookId: number) => {
    api
      .post(`ReadingProgress/markComplete?bookId=${bookId}`)
      .then((_) => {
        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      })
      .catch((error) => {
        console.error(error.response.data);
      });
  };

  const handleMarkIncomplete = (bookId: number) => {
    api
      .post(`ReadingProgress/markNotcomplete?bookId=${bookId}`)
      .then((_) => {
        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      })
      .catch((error) => {
        console.error(error);
      });
  };

  const handleResetReadingProgress = () => {
    api
      .post(`ReadingProgress/resetProgress?bookId=${book.id}`)
      .then((_) => {
        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        setIsResetProgressDialogOpen(false);
      });
  };

  const handleRemoveSeries = () => {
    api
      .post(`Series/reassignSeries`, {
        bookId: book.id,
        seriesId: 0,
      })
      .then((_) => {})
      .catch((error) => {
        console.error(error.response.data);
      })
      .finally(() => {
        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      });
  };

  const handleConvertToCbz = async () => {
    dispatch(setIsSyncing(true));

    api
      .post(`book/convertToCbZ?bookId=${book.id}`)
      .then(() => {
        dispatch(
          runSnack({
            isOpen: true,
            severity: "success",
            description: `${book.title} converted to Cbz format`,
          }),
        );
      })
      .catch((error) => {
        dispatch(
          runSnack({
            isOpen: true,
            severity: "warning",
            description: `${error.data} conversion request for ${book.title} failed`,
          }),
        );
      });

    dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
    dispatch(setIsSyncing(false));
  };

  const handleAddToToRead = () => {
    dispatch(addToToReadList(book.id));
  };

  const handleRemoveFromToRead = () => {
    dispatch(removeFromToReadList(book.id));
  };

  const iconSize = {
    width: localSettings.libraryCoverSize.width * 0.14,
    height: localSettings.libraryCoverSize.height * 0.14,
  };

  const handleMenuClose = () => {
    setMenuAnchorEl(null);
  };

  return (
    <div>
      <div
        className="bookControlsTop"
        style={{
          opacity: isTouchDevice || isHovering ? 1 : 0,
          pointerEvents: isTouchDevice || isHovering ? "auto" : "none",
        }}
      >
        {!isSelected && !book.isShared && (
          <IconButton
            className="rounded-full"
            onClick={(e) => {
              e.stopPropagation();
              handleSelectBook(book.id);
            }}
            aria-label={`Select ${book.title}`}
          >
            <Circle strokeWidth={2} className="bookIcon" style={iconSize} />
          </IconButton>
        )}

        {isSelected && !book.isShared && (
          <IconButton
            className="rounded-full"
            onClick={(e) => {
              e.stopPropagation();
              handleUnselectBook(book.id);
            }}
            aria-label={`Unselect ${book.title}`}
          >
            <CircleCheck
              strokeWidth={3}
              className="bookIcon"
              style={iconSize}
            />
          </IconButton>
        )}

        <div className="descriptionButton">
          <IconButton
            className="rounded-full"
            onClick={(e) => {
              e.stopPropagation();
              dispatch(setIsDescDialogOpen({ dialog: true, bookId: book.id }));
            }}
            aria-label={`Description for ${book.title}`}
          >
            <FileTextIcon
              strokeWidth={2}
              className="bookIcon"
              style={iconSize}
            />
          </IconButton>
        </div>

        <div className="contextData">
          <IconButton
            onClick={(e) => {
              e.stopPropagation();
              setMenuAnchorEl(e.currentTarget);
            }}
            aria-label="Show Book Context Menu"
          >
            <EllipsisIcon
              strokeWidth={2}
              className="bookIcon"
              style={iconSize}
            />
          </IconButton>
          <Menu
            anchorEl={menuAnchorEl}
            open={Boolean(menuAnchorEl)}
            onClose={handleMenuClose}
            onClick={(e) => e.stopPropagation()}
          >
            {!book.isShared && (
              <MenuItem
                onClick={() => {
                  dispatch(
                    setIsBookDialogOpen({ dialog: true, bookId: book.id }),
                  );
                  handleMenuClose();
                }}
                aria-label="View Description"
                disabled={authStatus !== "authenticated"}
              >
                Edit Metadata
              </MenuItem>
            )}

            {!book.collections.some((c) => c.collectionTitle === "To Read") &&
              !isCurrentlyReading && (
                <MenuItem onClick={handleAddToToRead}>Add To To Read</MenuItem>
              )}

            {book.collections.some((c) => c.collectionTitle === "To Read") &&
              !isCurrentlyReading && (
                <MenuItem onClick={handleRemoveFromToRead}>
                  Remove From To Read
                </MenuItem>
              )}

            {book.readingProgress?.isComplete ? (
              <MenuItem
                onClick={() => {
                  handleMarkIncomplete(book.id);
                  handleMenuClose();
                }}
                aria-label="Mark as Unfinished"
                disabled={authStatus !== "authenticated"}
              >
                Mark as Unfinished
              </MenuItem>
            ) : (
              <MenuItem
                onClick={() => {
                  handleMarkComplete(book.id);
                  handleMenuClose();
                }}
                aria-label="Mark as Finished"
                disabled={authStatus !== "authenticated"}
              >
                Mark as Finished
              </MenuItem>
            )}
            <MenuItem
              onClick={() => {
                setIsResetProgressDialogOpen(true);
                handleMenuClose();
              }}
              aria-label="Reset Reading Progress"
              disabled={authStatus !== "authenticated"}
            >
              Reset Reading Progress
            </MenuItem>
            {authStatus === "authenticated" && (
              <MenuItem
                onClick={() => {
                  if (book.format === "Epub") {
                    dispatch(
                      setIsFixMismatchDialogOpen({
                        dialog: true,
                        bookId: book.id,
                      }),
                    );
                  } else if (isComicVineAvailable) {
                    dispatch(
                      setIsComicVineFixMismatchDialogOpen({
                        dialog: true,
                        bookId: book.id,
                      }),
                    );
                  } else {
                    dispatch(
                      setIsFixMismatchDialogOpen({
                        dialog: true,
                        bookId: book.id,
                      }),
                    );
                  }
                  handleMenuClose();
                }}
                aria-label="Fix Mismatch"
                disabled={authStatus !== "authenticated"}
              >
                Fix Mismatch
              </MenuItem>
            )}

            {downloadStatus === "downloaded" && (
              <MenuItem
                onClick={() => {
                  dispatch(deleteDownload(String(book.id)));
                }}
              >
                Remove Download - {formatBytes(totalSize)}
              </MenuItem>
            )}
            {book.seriesId !== null && !book.isShared && (
              <MenuItem
                onClick={() => setIsRemoveFromSeriesDialogOpen(true)}
                disabled={authStatus !== "authenticated"}
              >
                Remove From Series
              </MenuItem>
            )}
            {book.isImageBased && book.format !== "Cbz" && (
              <MenuItem
                onClick={handleConvertToCbz}
                disabled={authStatus !== "authenticated"}
              >
                Convert to Cbz
              </MenuItem>
            )}
          </Menu>
        </div>
      </div>

      {isResetProgressDialogOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <Dialog
            open={isResetProgressDialogOpen}
            onClose={() => setIsResetProgressDialogOpen(false)}
          >
            <DialogTitle>Reset Reading Progress?</DialogTitle>
            <DialogContent>
              <Typography>
                This will reset the reading progress for {book.title}. Are you
                sure?
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button
                variant="outlined"
                onClick={() => {
                  setIsResetProgressDialogOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                color="error"
                onClick={handleResetReadingProgress}
              >
                Confirm
              </Button>
            </DialogActions>
          </Dialog>
        </div>
      )}
      <div onClick={(e) => e.stopPropagation()}>
        <Dialog
          open={isRemoveFromSeriesDialogOpen}
          onClose={() => setIsRemoveFromSeriesDialogOpen(false)}
        >
          <DialogTitle>Remove From Series?</DialogTitle>
          <DialogContent>
            <Typography>
              This will remove {book.title} from its assigned series. Are you
              sure?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button
              variant="outlined"
              onClick={() => {
                setIsRemoveFromSeriesDialogOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={handleRemoveSeries}
            >
              Confirm
            </Button>
          </DialogActions>
        </Dialog>
      </div>
    </div>
  );
};
