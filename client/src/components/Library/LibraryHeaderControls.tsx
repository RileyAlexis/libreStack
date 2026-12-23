import { useSelector, useDispatch } from "react-redux";
import { useState, useEffect } from "react";
import { useMatch } from "react-router";
import type { LibreRootState } from "@/types/LibreRootState";
import type { AppDispatch } from "@/redux/store";
import type { SortByType } from "@/types/AppSettings";
import type { BookType } from "@/types/BookType";

import { api } from "@/utils/api";

// Actions
import { fetchLibraryData } from "@/redux/reducers/LibraryReducer";
import { runSnack } from "@/redux/reducers/SnackReducer";
import {
  clearSelectedBooks,
  selectMultipleBooks,
} from "@/redux/reducers/SelectedReducer";
import {
  setSortBy,
  setAscending,
  setIsSyncing,
} from "@/redux/reducers/AppSettingsReducer";
import type { LibraryListEntry } from "@/redux/Selectors/LibrarySelector";

// UI
import {
  Autocomplete,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  ButtonGroup,
  Button,
  Typography,
  IconButton,
  Tooltip,
  Divider,
  Menu,
  MenuItem,
  CircularProgress,
} from "@mui/material";
import {
  CircleXIcon,
  ArrowDownAZ,
  ArrowUpAZ,
  BookXIcon,
  EllipsisVertical,
  ArrowDownUp,
  ArrowUpDown,
  ArrowDownWideNarrow,
  BookDashed,
  BookCheck,
  CircleDashedCheck,
} from "lucide-react";

// Components
import { AssignToSeriesDialog } from "./AssignToSeriesDialog";
import { AddToCollectionDialog } from "./AddToCollectionDialog";

import "./LibraryHeaderControls.css";
import {
  deleteDownload,
  selectBookDownloadedSize,
} from "@/redux/reducers/DownloadReducer";
import { formatBytes } from "./BookCard/formatBytes";

interface LibraryHeaderControlsProps {
  libraryEntries?: LibraryListEntry[];
  seriesBooks?: BookType[];
  collectionBooks?: BookType[];
}

export const LibraryHeaderControls: React.FC<LibraryHeaderControlsProps> = ({
  libraryEntries,
  seriesBooks,
  collectionBooks,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const seriesMatch = useMatch("/series/:seriesId");
  const collectionMatch = useMatch("/collection/:collectionId");
  const isSeriesView = Boolean(seriesMatch);
  const isCollectionView = Boolean(collectionMatch);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isAddToSeriesOpen, setIsAddToSeriesOpen] = useState(false);
  const [isAddToCollectionOpen, setIsAddToCollectionOpen] = useState(false);
  const [isRemoveFromCollectionOpen, setIsRemoveFromCollectionOpen] =
    useState(false);
  const [isRemoveDownloadsDialogOpen, setIsRemoveDownloadsDialogOpen] =
    useState(false);
  const [viewTitle, setViewTitle] = useState("");
  const [isConversionOpen, setIsConversionOpen] = useState(false);
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const selections = useSelector((state: LibreRootState) => state.selections);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [sortAnchorEl, setSortAnchorEl] = useState<null | HTMLElement>(null);
  const totalSelectedDownloadSize = useSelector((state: LibreRootState) =>
    selections.selectedBooks.reduce(
      (total, bookId) => total + selectBookDownloadedSize(bookId)(state),
      0,
    ),
  );
  const sortMenuOpen = Boolean(sortAnchorEl);
  const menuOpen = Boolean(anchorEl);
  const isTouchDevice = /iPad|iPhone|iPod|Android/.test(navigator.userAgent);
  const isSmall = window.innerWidth < 600;
  const isSyncing = useSelector(
    (state: LibreRootState) => state.appSettings.isSyncing,
  );
  const iconSize = isSmall ? 20 : 24;

  const seriesTitle = useSelector((state: LibreRootState) => {
    if (!seriesMatch) return null;
    const seriesId = Number(seriesMatch.params.seriesId);
    const book = state.library.books.find((b) => b.seriesId === seriesId);
    return book?.series?.seriesTitle ?? null;
  });

  const collectionTitle = useSelector((state: LibreRootState) => {
    if (!collectionMatch) return null;
    const collectionId = Number(collectionMatch.params.collectionId);
    const book = state.library.books.find((b) =>
      b.collections.some((c) => c.id === collectionId),
    );
    return (
      book?.collections.find((c) => c.id === collectionId)?.collectionTitle ??
      null
    );
  });

  useEffect(() => {
    setViewTitle(seriesTitle ?? collectionTitle ?? "");
  }, [seriesTitle, collectionTitle]);

  const sortingOptions: SortByType[] = [
    "Author",
    "Title",
    "Last Read",
    "Recently Added",
  ];

  const handleSortChange = (value: SortByType) => {
    dispatch(setSortBy(value));
  };

  const handleClearSelection = () => {
    dispatch(clearSelectedBooks());
  };

  const handleAscending = () => {
    dispatch(setAscending(true));
  };

  const handleDescending = () => {
    dispatch(setAscending(false));
  };

  const handleMarkAsRead = async () => {
    const results = await Promise.allSettled(
      selections.selectedBooks.map((bookId) =>
        api.post(`ReadingProgress/markComplete?bookId=${bookId}`),
      ),
    );

    const failures = results.filter((r) => r.status === "rejected");
    if (failures.length > 0) {
      console.error(
        `${failures.length} mark-as-read requests failed`,
        failures,
      );
      dispatch(
        runSnack({
          isOpen: true,
          severity: "error",
          description: `Request Failed: ${failures[0].reason.response.data.error}`,
        }),
      );
    } else {
      dispatch(
        runSnack({
          isOpen: true,
          severity: "success",
          description: `${selections.selectedBooks.length} book(s) marked as read`,
        }),
      );
    }
    dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
  };

  const handleMarkAsUnread = async () => {
    const results = await Promise.allSettled(
      selections.selectedBooks.map((bookId) =>
        api.post(`ReadingProgress/markNotComplete?bookId=${bookId}`),
      ),
    );

    const failures = results.filter((r) => r.status === "rejected");
    if (failures.length > 0) {
      console.error(
        `${failures.length} mark-as-read requests failed`,
        failures,
      );
      dispatch(
        runSnack({
          isOpen: true,
          severity: "error",
          description: `Request Failed: ${failures[0].reason.response.data.error}`,
        }),
      );
    } else {
      dispatch(
        runSnack({
          isOpen: true,
          severity: "success",
          description: `${selections.selectedBooks.length} book(s) marked as unread`,
        }),
      );
    }
    dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
  };

  const handleQueryOpenLibrary = async () => {
    dispatch(setIsSyncing(true));
    const results = await Promise.allSettled(
      selections.selectedBooks.map((bookId) =>
        api.get(`metadata/queryOpenLibraryData?bookId=${bookId}`),
      ),
    );

    const failures = results.filter((r) => r.status === "rejected");
    if (failures.length > 0) {
      console.error(
        `${failures.length} open library requests failed`,
        failures,
      );
    }
    dispatch(setIsSyncing(false));
    dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
  };

  const handleConvertToCbz = async () => {
    setIsConversionOpen(false);
    dispatch(setIsSyncing(true));
    const results = await Promise.allSettled(
      selections.selectedBooks.map((bookId) =>
        api.post(`book/convertToCbZ?bookId=${bookId}`),
      ),
    );

    const failures = results.filter((r) => r.status === "rejected");
    if (failures.length > 0) {
      console.error(
        `${failures.length} Some conversion requests failed`,
        failures,
      );
      dispatch(
        runSnack({
          isOpen: true,
          severity: "warning",
          description: `${failures.length} conversion requests failed`,
        }),
      );
    } else {
      dispatch(
        runSnack({
          isOpen: true,
          severity: "success",
          description: `${selections.selectedBooks.length} Books converted to Cbz format`,
        }),
      );
    }
    dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
    dispatch(setIsSyncing(false));
  };

  const handleRemoveDownloads = () => {
    setIsRemoveDownloadsDialogOpen(false);
    selections.selectedBooks.forEach((item) => {
      dispatch(deleteDownload(String(item)));
    });
    dispatch(clearSelectedBooks());
  };

  // ! Searching Comic Vine is unreliable
  // const handleQueryComicVine = async () => {
  //   dispatch(setIsSyncing(true));
  //   const results = await Promise.allSettled(
  //     selections.selectedBooks.map((bookId) =>
  //       api.get(`comicVine/queryComicVine?bookId=${bookId}`),
  //     ),
  //   );

  //   const failures = results.filter((r) => r.status === "rejected");
  //   if (failures.length > 0) {
  //     console.error(`${failures.length} Comic Vine requests failed`, failures);
  //   }
  //   dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
  //   dispatch(setIsSyncing(false));
  // };

  const handleQueryWikidata = async () => {
    dispatch(setIsSyncing(true));
    const results = await Promise.allSettled(
      selections.selectedBooks.map((bookId) =>
        api.get(`metadata/queryWikidata?bookId=${bookId}`),
      ),
    );

    const failures = results.filter((r) => r.status === "rejected");
    if (failures.length > 0) {
      console.error(`${failures.length} wikidata requests failed`, failures);
    }
    dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
    dispatch(setIsSyncing(false));
  };

  const handleDeleteSelections = async () => {
    setIsDeleteOpen(false);
    const results = await Promise.allSettled(
      selections.selectedBooks.map((bookId) =>
        api.delete(`Book/bookEntry?bookId=${bookId}`),
      ),
    );

    const failures = results.filter((r) => r.status === "rejected");
    if (failures.length > 0) {
      console.error(`${failures.length} delete requests failed`, failures);
      dispatch(
        runSnack({
          isOpen: true,
          severity: "error",
          description: `Request Failed: ${failures[0].reason.response.data.error}`,
        }),
      );
    } else {
      dispatch(
        runSnack({
          isOpen: true,
          severity: "success",
          description: `${selections.selectedBooks.length} book(s) deleted`,
        }),
      );
    }
    dispatch(clearSelectedBooks());
    dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
  };

  const handleRemoveFromCollection = async () => {
    try {
      await Promise.all(
        selections.selectedBooks.map((item) =>
          api.post("collections/removeBookFromCollection", {
            bookId: item,
            collectionId: collectionMatch?.params.collectionId,
          }),
        ),
      );
    } catch (error: any) {
      console.error(error.response.data);
    } finally {
      setIsRemoveFromCollectionOpen(false);
      dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      dispatch(clearSelectedBooks());
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleClickSortMenu = (event: React.MouseEvent<HTMLElement>) => {
    setSortAnchorEl(event.currentTarget);
  };

  const handleCloseSortMenu = () => {
    setSortAnchorEl(null);
  };

  const handleSelectAll = () => {
    if (libraryEntries) {
      for (const entry of libraryEntries) {
        let books: number[] = [];
        if (entry.entryKind === "book" && entry.book?.id) {
          books.push(entry.book?.id);
        }
        dispatch(selectMultipleBooks(books));
      }
    } else if (seriesBooks) {
      let books: number[] = [];
      for (const book of seriesBooks) {
        books.push(book.id);
      }
      dispatch(selectMultipleBooks(books));
    } else if (collectionBooks) {
      let books: number[] = [];
      for (const book of collectionBooks) {
        books.push(book.id);
      }
      dispatch(selectMultipleBooks(books));
    }
  };

  return (
    <div className="libraryHeaderControlsContainer">
      <div className="libraryHeaderControls">
        {selections.selectedBooks.length > 0 && (
          <div className="selectedContainer">
            <div className="selectedItems">
              <Tooltip title="Clear Selection">
                <CircleXIcon
                  size={iconSize}
                  strokeWidth={2}
                  color="red"
                  onClick={handleClearSelection}
                  style={{ cursor: "pointer" }}
                />
              </Tooltip>
              {selections.selectedBooks.length}
              <Tooltip title="Select All">
                <IconButton onClick={handleSelectAll}>
                  <CircleDashedCheck
                    id="selectAllButton"
                    size={iconSize}
                    strokeWidth={2}
                    color="green"
                  />
                </IconButton>
              </Tooltip>
            </div>
            <Divider orientation="vertical" aria-hidden="true" flexItem />
            <div className="selectedMenuContainer">
              <div className="selectedButtonsContainer">
                <Tooltip title="Mark as Read">
                  <IconButton onClick={handleMarkAsRead}>
                    <BookCheck color="green" size={iconSize} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Mark as Unread">
                  <IconButton onClick={handleMarkAsUnread}>
                    <BookDashed size={iconSize} />
                  </IconButton>
                </Tooltip>

                <Tooltip title="Delete">
                  <IconButton onClick={() => setIsDeleteOpen(true)}>
                    <BookXIcon color="var(--destructive" size={iconSize} />
                  </IconButton>
                </Tooltip>
                <Divider orientation="vertical" aria-hidden="true" flexItem />
                <IconButton
                  onClick={handleClick}
                  aria-label="more"
                  aria-controls={menuOpen ? "long-menu" : undefined}
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                >
                  <EllipsisVertical size={iconSize} />
                </IconButton>
                <Menu anchorEl={anchorEl} open={menuOpen} onClose={handleClose}>
                  <MenuItem onClick={() => setIsAddToSeriesOpen(true)}>
                    Assign To Series
                  </MenuItem>
                  <MenuItem onClick={() => setIsAddToCollectionOpen(true)}>
                    Add To Collection
                  </MenuItem>
                  {isCollectionView && (
                    <MenuItem
                      onClick={() => setIsRemoveFromCollectionOpen(true)}
                    >
                      Remove From Collection
                    </MenuItem>
                  )}
                  <MenuItem onClick={handleQueryOpenLibrary}>
                    {isSyncing ? (
                      <>
                        <CircularProgress size={14} sx={{ mr: 1 }} />
                        Loading
                      </>
                    ) : (
                      "Query Open Library"
                    )}
                  </MenuItem>
                  <MenuItem onClick={handleQueryWikidata}>
                    {isSyncing ? (
                      <>
                        <CircularProgress size={14} sx={{ mr: 1 }} />
                        Loading
                      </>
                    ) : (
                      "Query Wikidata"
                    )}
                  </MenuItem>
                  <MenuItem onClick={() => setIsConversionOpen(true)}>
                    {isSyncing ? (
                      <>
                        <CircularProgress size={14} sx={{ mr: 1 }} />
                      </>
                    ) : (
                      "Convert to Cbz"
                    )}
                  </MenuItem>
                  {appSettings.libraryLayout.showOnlyDownloaded && (
                    <MenuItem
                      onClick={() => {
                        setIsRemoveDownloadsDialogOpen(true);
                        handleClose();
                      }}
                    >
                      Remove Download - {formatBytes(totalSelectedDownloadSize)}
                    </MenuItem>
                  )}
                </Menu>
              </div>

              <Dialog
                open={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
              >
                <DialogTitle>Are you sure?</DialogTitle>
                <DialogContent>
                  This will permanently delete books from disk and they cannot
                  be recovered.
                </DialogContent>
                <DialogActions>
                  <Button
                    variant="outlined"
                    onClick={() => setIsDeleteOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    color="error"
                    onClick={handleDeleteSelections}
                  >
                    Delete!
                  </Button>
                </DialogActions>
              </Dialog>
            </div>
          </div>
        )}
        {(isSeriesView || isCollectionView) &&
          selections.selectedBooks.length === 0 && (
            <div className="headerInfoContainer">
              <Typography variant="h6" noWrap>
                {viewTitle}
                {appSettings.libraryLayout.showOnlyDownloaded && (
                  <span> - Downloaded Books</span>
                )}
              </Typography>
            </div>
          )}
        {!isSeriesView &&
          !isCollectionView &&
          appSettings.libraryLayout.showOnlyDownloaded &&
          selections.selectedBooks.length === 0 && (
            <div className="headerInfoContainer">
              <Typography variant="h6" noWrap>
                <span>Downloaded Books</span>
              </Typography>
            </div>
          )}

        <div className="sortingContainer">
          {!isTouchDevice && (
            <div className="sortingBox">
              <ButtonGroup>
                <Button variant="outlined" onClick={handleAscending}>
                  <ArrowDownAZ size={iconSize} />
                </Button>
                <Button variant="outlined" onClick={handleDescending}>
                  <ArrowUpAZ size={iconSize} />
                </Button>
              </ButtonGroup>
              <Typography
                id="sortingLabel"
                component="label"
                htmlFor="sortingCombo"
              >
                Sort By:{" "}
              </Typography>
              <Autocomplete<SortByType, false, true>
                id="sortingCombo"
                size="small"
                disableClearable
                options={sortingOptions}
                value={appSettings.libraryLayout.sortBy ?? "Recently Added"}
                onChange={(_, value) => {
                  if (value) handleSortChange(value);
                }}
                renderInput={(params) => (
                  <TextField {...params} placeholder="Sort by" />
                )}
              />
            </div>
          )}
          {isTouchDevice && (
            <div>
              {appSettings.libraryLayout.sortAscending && (
                <IconButton onClick={handleDescending}>
                  <ArrowDownUp size={iconSize} />
                </IconButton>
              )}
              {!appSettings.libraryLayout.sortAscending && (
                <IconButton onClick={handleAscending}>
                  <ArrowUpDown size={iconSize} />
                </IconButton>
              )}
            </div>
          )}
          {isTouchDevice && (
            <div>
              <IconButton
                onClick={handleClickSortMenu}
                aria-label="more"
                aria-controls={sortMenuOpen ? "long-menu" : undefined}
                aria-expanded={sortMenuOpen}
                aria-haspopup="true"
              >
                <ArrowDownWideNarrow size={iconSize} />
              </IconButton>
              <Menu
                anchorEl={sortAnchorEl}
                open={sortMenuOpen}
                onClose={handleCloseSortMenu}
              >
                <MenuItem onClick={() => handleSortChange("Title")}>
                  Sort by Title
                </MenuItem>
                <MenuItem onClick={() => handleSortChange("Author")}>
                  Sort by Author
                </MenuItem>
                <MenuItem onClick={() => handleSortChange("Last Read")}>
                  Sort by Last Read
                </MenuItem>
                <MenuItem onClick={() => handleSortChange("Recently Added")}>
                  Sort by Recently Added
                </MenuItem>
              </Menu>
            </div>
          )}
        </div>
      </div>
      <Dialog open={isAddToSeriesOpen} onClose={setIsAddToSeriesOpen}>
        <AssignToSeriesDialog setIsAddToSeriesOpen={setIsAddToSeriesOpen} />
      </Dialog>
      <Dialog open={isAddToCollectionOpen} onClose={setIsAddToCollectionOpen}>
        <AddToCollectionDialog
          setIsAddToCollectionOpen={setIsAddToCollectionOpen}
        />
      </Dialog>

      {/* Remove books from Collection confirmation dialog */}
      <Dialog
        open={isRemoveFromCollectionOpen}
        onClose={setIsRemoveFromCollectionOpen}
      >
        <DialogTitle>
          Remove {selections.selectedBooks.length} books from {collectionTitle}?
        </DialogTitle>
        <DialogActions>
          <Button
            variant="outlined"
            onClick={() => setIsRemoveFromCollectionOpen(false)}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleRemoveFromCollection}
          >
            Confirm!
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={isConversionOpen}
        onClose={() => setIsConversionOpen(false)}
      >
        <DialogTitle>
          Convert {selections.selectedBooks.length} to CBZ Format?
        </DialogTitle>
        <DialogContent>
          <Typography>
            This will convert the selected comic books to Cbz format which can
            be used with LibreStack. The original files will not be retained.
            This cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            variant="outlined"
            onClick={() => {
              setIsConversionOpen(false);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConvertToCbz}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={isRemoveDownloadsDialogOpen}
        onClose={() => setIsRemoveDownloadsDialogOpen(false)}
      >
        <DialogTitle>
          Remove {selections.selectedBooks.length} books from downloaded local
          storage?
        </DialogTitle>
        <DialogContent>
          <Typography>
            These books will no longer be available in offline mode.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            variant="outlined"
            onClick={() => {
              setIsRemoveDownloadsDialogOpen(false);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleRemoveDownloads}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};
