import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { api } from "@/utils/api";
import type { BookType, SeriesType } from "@/types/BookType";
import type { AppDispatch } from "@/redux/store";

import { fetchLibraryData } from "@/redux/reducers/LibraryReducer";
import {
  DialogContent,
  DialogTitle,
  Select,
  MenuItem,
  Alert,
  AlertTitle,
  Button,
  ButtonGroup,
  TextField,
  CircularProgress,
  Typography,
  Box,
  Tooltip,
  IconButton,
} from "@mui/material";
import { Plus, CircleXIcon } from "lucide-react";

import "./BookCardDialog.css";
import type { LibreRootState } from "@/types/LibreRootState";

// ---------------------------------------------------------------------------
// FIELD ORDER
// ---------------------------------------------------------------------------
type EditableField = Exclude<keyof BookType, "series" | "seriesId">;

type FieldConfig =
  | { kind: "series" }
  | { kind: "seriesTotal" }
  | { kind: "text"; id: EditableField; label: string }
  | { kind: "textarea"; id: EditableField; label: string };

const FIELD_ORDER: FieldConfig[] = [
  { kind: "text", id: "title", label: "Title" },
  { kind: "text", id: "author", label: "Author" },
  { kind: "series" },
  { kind: "text", id: "seriesOrder", label: "Series Order" },
  { kind: "seriesTotal" },
  { kind: "text", id: "publisher", label: "Publisher" },
  { kind: "text", id: "publishDate", label: "Published Date" },
  { kind: "textarea", id: "description", label: "Description" },
  { kind: "text", id: "isbn", label: "ISBN" },
  { kind: "text", id: "isbn13", label: "ISBN-13" },
  { kind: "text", id: "lccn", label: "LCCN" },
  { kind: "text", id: "openLibraryWorkId", label: "Open Library Work ID" },
  {
    kind: "text",
    id: "openLibraryEditionId",
    label: "Open Library Edition ID",
  },
  { kind: "text", id: "openLibraryAuthorId", label: "Open Library Author ID" },
  { kind: "text", id: "openLibraryCoverId", label: "Open Library Cover ID" },
  { kind: "text", id: "wikidataId", label: "Wikidata ID" },
  { kind: "text", id: "wikidataAuthorId", label: "Wikidata Author Id" },
  { kind: "text", id: "wikiAuthorURL", label: "Wikidata Author URL" },
  { kind: "text", id: "oclcWorldCat", label: "OCLC WorldCat" },
  { kind: "text", id: "comicVineId", label: "Comic Vine Id" },
  {
    kind: "text",
    id: "comicVineSiteDetailUrl",
    label: "Comic Vine Detail URL",
  },
  {
    kind: "text",
    id: "comicVineSiteVolumeUrl",
    label: "Comic Vine Volume URL",
  },
  { kind: "text", id: "comicVineCoverUrl", label: "Comic Vine Cover URL" },
  { kind: "text", id: "comicVineVolumeId", label: "Comic Vine Volume Id" },
];

interface BookCardDialogProps {
  bookId: number;
  close: () => void;
}

export const BookCardDialog: React.FC<BookCardDialogProps> = ({
  bookId,
  close,
}) => {
  const dispatch = useDispatch<AppDispatch>();

  const [book, setBook] = useState<BookType>();
  const [seriesList, setSeriesList] = useState<SeriesType[]>([]);
  const [seriesInput, setSeriesInput] = useState("");
  const [isAddingSeries, setIsAddingSeries] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isWikiSyncing, setIsWikiSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);

  // -- Data loading ----------------------------------------------------------

  useEffect(() => {
    const fetchSeriesData = async () => {
      try {
        const seriesResponse = await api.get(`series`);
        const sortedSeries = seriesResponse.data.sort((a: any, b: any) =>
          a.seriesTitle.localeCompare(b.seriesTitle),
        );
        setSeriesList(sortedSeries);
      } catch (error) {
        console.error("Failed to fetch global library data:", error);
      }
    };

    fetchSeriesData();
  }, []);

  useEffect(() => {
    // Fetch book details and sync series input when bookId changes
    api
      .get(`Book/getBookEntry?id=${bookId}`)
      .then((response) => {
        const newBook = response.data.value;
        setBook(newBook);
        // Sync series input state immediately after fetching the book
        setSeriesInput(newBook?.series?.seriesTitle ?? "");
      })
      .catch((error) => {
        console.error("Failed to fetch book entry:", error);
        setError("Could not load book details.");
      });
  }, [bookId]);

  // -- Field editing -----------------------------------------------------------

  const handleChange = (field: EditableField, value: string) => {
    setBook((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleBlur = (field: EditableField, value: string) => {
    const { readingProgress: _readingProgress, ...bookWithoutProgress } =
      book as any;

    api
      .patch(`book/updateBookEntry`, {
        ...bookWithoutProgress,
        [field]: value === "" ? null : value,
      })
      .then((response) => {
        setBook(response.data?.value ?? response.data);
      })
      .catch((err) => {
        console.error("Failed to save", field, err);
      });
  };

  // -- Series editing ----------------------------------------------------------

  const commitSeries = (rawValue: string) => {
    const trimmed = rawValue.trim();
    if (trimmed === (book?.series?.seriesTitle ?? "")) return;

    const { readingProgress: _readingProgress, ...bookWithoutProgress } =
      book as any;

    api
      .patch(`book/updateBookEntry`, {
        ...bookWithoutProgress,
        series: trimmed ? { seriesTitle: trimmed } : null,
      })
      .then((response) => {
        const returnedSeries: SeriesType | null =
          response.data?.value?.series ?? response.data?.series ?? null;

        setBook((prev) =>
          prev
            ? {
                ...prev,
                series: returnedSeries,
                seriesId: returnedSeries?.id ?? null,
              }
            : prev,
        );

        if (returnedSeries) {
          setSeriesList((prev) =>
            prev.some((s) => s.id === returnedSeries.id)
              ? prev
              : [...prev, returnedSeries],
          );
          setSeriesInput(returnedSeries.seriesTitle);
        } else {
          setSeriesInput("");
        }

        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      })
      .catch((err) => {
        console.error("Failed to save series", err);
        setError("Failed to save series.");
      });
  };

  const handleSeriesTotalChange = (value: number) => {
    setBook((prev) =>
      prev?.series
        ? { ...prev, series: { ...prev.series, seriesTotal: value } }
        : prev,
    );
  };

  const commitSeriesTotal = (value: string) => {
    if (!book?.series) return;
    const { readingProgress: _readingProgress, ...bookWithoutProgress } =
      book as any;

    api
      .patch(`book/updateBookEntry`, {
        ...bookWithoutProgress,
        series: {
          ...book.series,
          seriesTotal: value === "" ? null : Number(value),
        },
      })
      .then((response) => setBook(response.data?.value ?? response.data))
      .catch((err) => {
        console.error("Failed to save series total", err);
        setError("Failed to save series total.");
      });
  };

  // -- Metadata sync buttons -----------------------------------------------------

  const handleOpenLibrary = () => {
    setIsSyncing(true);
    setError(null);
    api
      .get(`metadata/queryOpenLibraryData?bookId=${bookId}`)
      .then(() => api.get(`Book/getBookEntry?id=${bookId}`))
      .then((response) => setBook(response.data.value))
      .catch((error) => {
        setError(
          error.response?.data?.error || "Failed to fetch Open Library data.",
        );
        console.error(error);
      })
      .finally(() => setIsSyncing(false));
  };

  const handleWikidata = () => {
    setIsWikiSyncing(true);
    setError(null);
    api
      .get(`metadata/queryWikidata?bookId=${bookId}`)
      .then(() => api.get(`Book/getBookEntry?id=${bookId}`))
      .then((response) => setBook(response.data.value))
      .catch((error) => {
        setError(
          error.response?.data?.error || "Failed to fetch Wikidata data.",
        );
        console.error(error);
      })
      .finally(() => setIsWikiSyncing(false));
  };

  const handleFetchCover = () => {
    setIsSyncing(true);
    setError(null);
    api
      .get(`metadata/fetchOpenLibraryCover?bookId=${bookId}`)
      .then((_) => {
        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      })
      .catch((error) => {
        setError(
          error.response?.data?.error || "Failed to fetch Wikidata data.",
        );
        console.error(error);
      })
      .finally(() => setIsSyncing(false));
  };

  const handleUseEpubCover = () => {
    setError(null);
    api
      .post(`Book/revertCoverToEpub?bookId=${bookId}`)
      .then((_) => {
        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      })
      .catch((error) => {
        setError(error.response?.data?.error || "Failed to Find Cover");
      });
  };

  // -- Field renderers -----------------------------------------------------------

  const renderTextField = (id: EditableField, label: string) => (
    <TextField
      key={id}
      id={id}
      label={label}
      fullWidth
      size="small"
      value={(book![id] as string) ?? ""}
      onChange={(e) => handleChange(id, e.target.value)}
      onBlur={() => handleBlur(id, book![id] as string)}
    />
  );

  const renderTextareaField = (id: EditableField, label: string) => (
    <TextField
      key={id}
      id={id}
      label={label}
      fullWidth
      multiline
      minRows={3}
      value={(book![id] as string) ?? ""}
      onChange={(e) => handleChange(id, e.target.value)}
      onBlur={() => handleBlur(id, book![id] as string)}
    />
  );

  const renderSeriesTotalField = () => (
    <TextField
      key="seriesTotal"
      label="Series Total"
      fullWidth
      size="small"
      disabled={!book?.series}
      value={book?.series?.seriesTotal ?? ""}
      onChange={(e) => handleSeriesTotalChange(Number(e.target.value))}
      onBlur={(e) => commitSeriesTotal(e.target.value)}
    />
  );

  const renderSeriesField = () => {
    if (isAddingSeries) {
      return (
        <Box key="series" className="seriesSelectorContainer">
          <div className="seriesSelectorBox">
            <TextField
              autoFocus
              fullWidth
              size="small"
              placeholder="New series name"
              value={seriesInput}
              onChange={(e) => setSeriesInput(e.target.value)}
              onBlur={() => {
                commitSeries(seriesInput);
                setIsAddingSeries(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  commitSeries(seriesInput);
                  setIsAddingSeries(false);
                }
                if (e.key === "Escape") {
                  setSeriesInput(book?.series?.seriesTitle ?? "");
                  setIsAddingSeries(false);
                }
              }}
            />
          </div>
          <Tooltip title="Clear">
            <Button
              disabled={!isAddingSeries}
              variant="contained"
              size="medium"
              onClick={() => {
                setSeriesInput(book?.series?.seriesTitle ?? "");
                setIsAddingSeries(false);
              }}
            >
              <Plus style={{ transform: "rotate(45deg)" }} />
            </Button>
          </Tooltip>
        </Box>
      );
    }

    return (
      <Box key="series" className="seriesSelectorContainer">
        <div className="seriesSelectorBox">
          <Select
            fullWidth
            size="small"
            displayEmpty
            value={book?.series?.seriesTitle ?? ""}
            onChange={(e) => commitSeries(e.target.value as string)}
            renderValue={(value) => (value ? (value as string) : "Series")}
          >
            {seriesList.map((item) => (
              <MenuItem key={item.id} value={item.seriesTitle}>
                {item.seriesTitle}
              </MenuItem>
            ))}
          </Select>
        </div>
        <Tooltip title="Add New Series">
          <Button
            disabled={isAddingSeries}
            variant="contained"
            size="medium"
            onClick={() => setIsAddingSeries(true)}
          >
            <Plus />
          </Button>
        </Tooltip>
      </Box>
    );
  };

  const renderField = (field: FieldConfig) => {
    switch (field.kind) {
      case "series":
        return renderSeriesField();
      case "textarea":
        return renderTextareaField(field.id, field.label);
      case "text":
        return renderTextField(field.id, field.label);
      case "seriesTotal":
        return renderSeriesTotalField();
    }
  };

  // -- Render ------------------------------------------------------------------

  if (!book) {
    return (
      <DialogContent>
        <DialogTitle>Loading...</DialogTitle>
      </DialogContent>
    );
  }

  return (
    <>
      <DialogTitle>
        {book.title}
        <Typography variant="body2" color="text.secondary">
          Edit metadata: Id {book.id}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Format: {book.format}
        </Typography>
        <Box className="metadataButtonsContainer" sx={{ mt: 1.5 }}>
          <Typography
            variant="caption"
            component="label"
            htmlFor="metadataButtons"
          >
            Get Metadata
          </Typography>
          <ButtonGroup
            id="metadataButtons"
            variant="outlined"
            color="secondary"
            fullWidth
          >
            <Button onClick={handleOpenLibrary} disabled={isSyncing}>
              {isSyncing ? (
                <>
                  <CircularProgress size={14} sx={{ mr: 1 }} />
                  Loading
                </>
              ) : (
                "Open Library"
              )}
            </Button>
            <Button onClick={handleWikidata} disabled={isWikiSyncing}>
              {isWikiSyncing ? (
                <>
                  <CircularProgress size={14} sx={{ mr: 1 }} />
                  Loading
                </>
              ) : (
                "Wikidata"
              )}
            </Button>
            <Button onClick={handleFetchCover} disabled={isSyncing}>
              {isSyncing ? (
                <CircularProgress size={14} />
              ) : (
                "Fetch Cover (Open Library)"
              )}
            </Button>
            <Button onClick={handleUseEpubCover}>Use Epub Cover</Button>
          </ButtonGroup>
          {error && (
            <Box sx={{ mt: 2 }}>
              <Alert severity="error">
                <AlertTitle>Error</AlertTitle>
                {error}
              </Alert>
            </Box>
          )}
        </Box>
      </DialogTitle>
      <IconButton
        aria-label="Close"
        onClick={close}
        sx={{ position: "absolute", right: 8, top: 8 }}
      >
        <CircleXIcon />
      </IconButton>
      <DialogContent className="bookCardDialogContent">
        <Box sx={{ display: "grid", gap: 2, py: 2 }}>
          {FIELD_ORDER.map(renderField)}
        </Box>
      </DialogContent>
    </>
  );
};
