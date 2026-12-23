import { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "@/redux/store";
import { api } from "@/utils/api";
import type { LibreRootState } from "@/types/LibreRootState";
import type { ComicVineSearchType } from "@/types/ComicVineSearchType";

// Actions
import { fetchLibraryData } from "@/redux/reducers/LibraryReducer";
import { setIsSyncing } from "@/redux/reducers/AppSettingsReducer";
import {
  closeLibreDialogs,
  setIsComicVineFixMismatchDialogOpen,
  setIsFixMismatchDialogOpen,
} from "@/redux/reducers/LibreDialogReducer";

// UI
import {
  DialogContent,
  DialogTitle,
  Dialog,
  DialogActions,
  Alert,
  AlertTitle,
  Button,
  TextField,
  CircularProgress,
  Typography,
  Box,
  IconButton,
  Link,
} from "@mui/material";
import { CircleXIcon } from "lucide-react";

import "./FixMisMatchDialog.css";
import "./FixMismatchComicVineDialog.css";

interface FixMisMatchComicVineDialogProps {
  bookId: number;
}

export const FixMisMatchComicVineDialog: React.FC<
  FixMisMatchComicVineDialogProps
> = ({ bookId }) => {
  const dispatch = useDispatch<AppDispatch>();
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const book = useSelector((state: LibreRootState) =>
    state.library.books.find((b) => b.id === bookId),
  );
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [isAlertSelectOpen, setIsAlertSelectOpen] = useState<boolean>(false);
  const [selectedResult, setSelectedResult] =
    useState<ComicVineSearchType | null>(null);
  const [searchResults, setSearchResults] = useState<
    ComicVineSearchType[] | null
  >(null);
  const requestId = useRef(0);

  const truncate = (text: string | null | undefined, maxLength = 20) => {
    if (!text) return "";
    return text.length > maxLength ? text.slice(0, maxLength) + "…" : text;
  };

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    api
      .get(`comicVine/searchComicVine?bookId=${book!.id}`)
      .then((response) => {
        if (cancelled) return;
        setSearchResults(response.data.value);
        console.log(response.data.value);
      })
      .catch((error) => console.error(error))
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleNewSearch = () => {
    if (!searchTerm) return;
    const id = ++requestId.current;
    setIsLoading(true);
    api
      .get(
        `comicVine/searchComicVine?bookId=${book!.id}&query=${encodeURIComponent(searchTerm)}`,
      )
      .then((response) => {
        if (id !== requestId.current) return;
        setSearchResults(response.data.value);
        console.log(response.data.value);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  };

  const handleSelectResult = async (item: ComicVineSearchType) => {
    setError(null);
    dispatch(setIsSyncing(true));
    dispatch(closeLibreDialogs());
    try {
      await api.patch("book/updateBookEntry", {
        id: item.bookId,
        title: item.title ?? item.seriesName,
        publishDate: item.publishDate,
        seriesOrder: item.seriesOrder,
        description: item.description,
        comicVineId: item.comicVineId,
        comicVineVolumeId: item.comicVineVolumeId,
        comicVineSiteDetailUrl: item.comicVineSiteDetailUrl,
        comicVineApiDetailUrl: item.comicVineApiDetailUrl,
        comicVineApiVolumeUrl: item.comicVineApiVolumeUrl,
        comicVineSiteVolumeUrl: item.comicVineSiteVolumeUrl,
        series: item.seriesName
          ? { seriesTitle: item.seriesName, seriesTotal: 0 }
          : null,
      });
    } catch (error: any) {
      setError(
        error.response?.data?.error || "Failed to update book metadata.",
      );
      console.error(error);
    } finally {
      dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      dispatch(setIsSyncing(false));
    }
  };

  const handleSwitchFromComicVineToOpenLibrary = () => {
    dispatch(
      setIsComicVineFixMismatchDialogOpen({ dialog: false, bookId: bookId }),
    );
    dispatch(setIsFixMismatchDialogOpen({ dialog: true, bookId: bookId }));
  };

  const handleStartSelection = (item: ComicVineSearchType) => {
    setSelectedResult(item);
    setIsAlertSelectOpen(true);
  };

  return (
    <>
      <DialogTitle
        style={{
          maxWidth: "90vw",
        }}
      >
        <div className="comicVineTitleContainer">
          Fix Mismatch
          <Typography variant="body2" color="text.secondary">
            {book!.title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {book!.author}
          </Typography>
          <Button onClick={handleSwitchFromComicVineToOpenLibrary}>
            Switch to Open Library
          </Button>
          {book?.coverImage && (
            <img
              src={`data:image/jpeg;base64,${book.coverImage}`}
              width="100px"
            />
          )}
          {error && (
            <Box sx={{ mt: 2 }}>
              <Alert severity="error">
                <AlertTitle>Error</AlertTitle>
                {error}
              </Alert>
            </Box>
          )}
        </div>
      </DialogTitle>
      <IconButton
        aria-label="Close"
        onClick={() => dispatch(closeLibreDialogs())}
        sx={{ position: "absolute", right: 8, top: 8 }}
      >
        <CircleXIcon />
      </IconButton>

      <DialogContent
        style={{ maxWidth: "90vw" }}
        className="max-h-[80vh] overflow-y-auto"
      >
        <div className="mismatchContentContainer">
          <div className="tableHeaderContainer">
            <div>
              <p style={{ textAlign: "center" }}>
                Comic Vine Results {searchResults?.[0]?.numResults ?? 0}
              </p>
            </div>
            <div className="searchTermContainer">
              <TextField
                id="searchTermBox"
                label="Search Term"
                size="small"
                placeholder="use search term"
                value={searchTerm ?? ""}
                fullWidth
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <Button variant="outlined" onClick={handleNewSearch}>
                Search
              </Button>
            </div>
          </div>
          {isLoading && (
            <Box
              className="emptyLoadingContainer"
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                py: 4,
              }}
            >
              <CircularProgress />
              <Typography variant="body2">Searching Comic Vine</Typography>
            </Box>
          )}

          {!isLoading && (
            <>
              {searchResults?.map((item) => (
                <div
                  key={item.comicVineId}
                  className="resultsCard"
                  onClick={() => handleStartSelection(item)}
                >
                  <div className="resultsData">
                    <div className="resultsDataTitle">
                      <Typography sx={{ fontWeight: "bold" }}>
                        {item.title}
                      </Typography>
                    </div>
                    <div className="resultsDataContainer">
                      <Typography>Series: {item.seriesName}</Typography>
                      <Typography>Series Order: {item.seriesOrder}</Typography>
                      <Typography>Publish Date: {item.publishDate}</Typography>
                      <Link
                        href={item.comicVineSiteDetailUrl}
                        target="_blank"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {truncate(item.comicVineSiteDetailUrl)}
                      </Link>
                    </div>
                    <div className="resultsCoverImageContainer">
                      {item.coverImage && (
                        <img
                          src={`data:image/jpeg;base64,${item.coverImage}`}
                          width="100px"
                        />
                      )}
                      {!item.coverImage && (
                        <Typography>No Cover Image</Typography>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              <Dialog
                open={isAlertSelectOpen}
                onClose={() => {
                  setIsAlertSelectOpen(false);
                  setSelectedResult(null);
                }}
              >
                <DialogContent>
                  <Typography>
                    Replace book meta data with {selectedResult?.title} by{" "}
                    {selectedResult?.seriesName}
                  </Typography>
                </DialogContent>
                <DialogActions>
                  <Button
                    variant="outlined"
                    onClick={() => {
                      setIsAlertSelectOpen(false);
                      setSelectedResult(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    onClick={() => {
                      if (selectedResult) handleSelectResult(selectedResult);
                      setIsAlertSelectOpen(false);
                    }}
                  >
                    Confirm
                  </Button>
                </DialogActions>
              </Dialog>
            </>
          )}
        </div>
      </DialogContent>
    </>
  );
};
