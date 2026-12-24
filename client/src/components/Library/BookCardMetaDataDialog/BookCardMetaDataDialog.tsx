import { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  ButtonGroup,
  CircularProgress,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Typography,
} from "@mui/material";
import { CircleXIcon } from "lucide-react";

import { api } from "@/utils/api";
import type { BookType, SeriesType } from "@/types/BookType";
import type { AppDispatch } from "@/redux/store";
import {
  refreshBookEntry,
  saveBookEntry,
} from "@/redux/reducers/LibraryReducer";

import {
  FIELD_ORDER,
  type EditableField,
  type FieldConfig,
} from "./bookFields";
import { SeriesSelect } from "./SeriesSelect";
import "./BookCardMetaDataDialog.css";

interface BookCardDialogProps {
  bookId: number;
  close: () => void;
}

export const BookCardMetaDataDialog: React.FC<BookCardDialogProps> = ({
  bookId,
  close,
}) => {
  const dispatch = useDispatch<AppDispatch>();

  const [book, setBook] = useState<BookType>();
  const [seriesList, setSeriesList] = useState<SeriesType[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isWikiSyncing, setIsWikiSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // last version known to be on the server, used to skip no-op saves
  const savedBook = useRef<BookType>(undefined);

  const applyBook = (next: BookType) => {
    savedBook.current = next;
    setBook(next);
  };

  // -- Loading ---------------------------------------------------------------

  useEffect(() => {
    api
      .get(`series`)
      .then((response) =>
        setSeriesList(
          response.data.sort((a: SeriesType, b: SeriesType) =>
            a.seriesTitle.localeCompare(b.seriesTitle),
          ),
        ),
      )
      .catch((err) => console.error("Failed to fetch series:", err));
  }, []);

  useEffect(() => {
    api
      .get(`Book/getBookEntry?id=${bookId}`)
      .then((response) => applyBook(response.data.value))
      .catch((err) => {
        console.error("Failed to fetch book entry:", err);
        setError("Could not load book details.");
      });
  }, [bookId]);

  // -- Saving ----------------------------------------------------------------

  const save = async (next: BookType) => {
    setError(null);
    try {
      const updated = await dispatch(saveBookEntry(next)).unwrap();
      applyBook(updated);

      const series = updated.series;
      if (series) {
        setSeriesList((prev) =>
          prev.some((s) => s.id === series.id) ? prev : [...prev, series],
        );
      }
    } catch (err) {
      console.error("Failed to save book", err);
      setError("Failed to save changes.");
    }
  };

  const saveField = (id: EditableField) => {
    if (!book || book[id] === savedBook.current?.[id]) return;
    const value = book[id] === "" ? null : book[id];
    save({ ...book, [id]: value } as BookType);
  };

  const saveSeries = (rawTitle: string) => {
    if (!book) return;
    const seriesTitle = rawTitle.trim();
    if (seriesTitle === (book.series?.seriesTitle ?? "")) return;
    const series = seriesTitle ? { seriesTitle } : null;
    save({ ...book, series } as BookType);
  };

  const saveSeriesTotal = () => {
    if (!book?.series) return;
    if (book.series.seriesTotal === savedBook.current?.series?.seriesTotal) {
      return;
    }
    save(book);
  };

  // -- Metadata buttons ------------------------------------------------------

  const runMetadataAction = async (
    action: () => Promise<unknown>,
    setBusy: (busy: boolean) => void,
    failureMessage: string,
  ) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      applyBook(await dispatch(refreshBookEntry(bookId)).unwrap());
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || failureMessage);
    } finally {
      setBusy(false);
    }
  };

  const handleOpenLibrary = () =>
    runMetadataAction(
      () => api.get(`metadata/queryOpenLibraryData?bookId=${bookId}`),
      setIsSyncing,
      "Failed to fetch Open Library data.",
    );

  const handleWikidata = () =>
    runMetadataAction(
      () => api.get(`metadata/queryWikidata?bookId=${bookId}`),
      setIsWikiSyncing,
      "Failed to fetch Wikidata data.",
    );

  const handleFetchCover = () =>
    runMetadataAction(
      () => api.get(`metadata/fetchOpenLibraryCover?bookId=${bookId}`),
      setIsSyncing,
      "Failed to fetch Open Library cover.",
    );

  const handleUseEpubCover = () =>
    runMetadataAction(
      () => api.post(`Book/revertCoverToEpub?bookId=${bookId}`),
      setIsSyncing,
      "Failed to Find Cover",
    );

  // -- Render ----------------------------------------------------------------

  if (!book) {
    return (
      <DialogContent>
        <DialogTitle>{error ?? "Loading..."}</DialogTitle>
      </DialogContent>
    );
  }

  const renderField = (field: FieldConfig) => {
    switch (field.kind) {
      case "series":
        return (
          <SeriesSelect
            key="series"
            value={book.series?.seriesTitle ?? ""}
            seriesList={seriesList}
            onCommit={saveSeries}
          />
        );
      case "seriesTotal":
        return (
          <TextField
            key="seriesTotal"
            label="Series Total"
            fullWidth
            size="small"
            disabled={!book.series}
            value={book.series?.seriesTotal ?? ""}
            onChange={(e) =>
              setBook({
                ...book,
                series: {
                  ...book.series!,
                  seriesTotal: Number(e.target.value),
                },
              })
            }
            onBlur={saveSeriesTotal}
          />
        );
      case "text":
      case "textarea": {
        const isTextarea = field.kind === "textarea";
        return (
          <TextField
            key={field.id}
            id={field.id}
            label={field.label}
            fullWidth
            size={isTextarea ? "medium" : "small"}
            multiline={isTextarea}
            minRows={isTextarea ? 3 : undefined}
            value={(book[field.id] as string) ?? ""}
            onChange={(e) => setBook({ ...book, [field.id]: e.target.value })}
            onBlur={() => saveField(field.id)}
          />
        );
      }
    }
  };

  const spinner = (
    <>
      <CircularProgress size={14} sx={{ mr: 1 }} />
      Loading
    </>
  );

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
              {isSyncing ? spinner : "Open Library"}
            </Button>
            <Button onClick={handleWikidata} disabled={isWikiSyncing}>
              {isWikiSyncing ? spinner : "Wikidata"}
            </Button>
            <Button onClick={handleFetchCover} disabled={isSyncing}>
              {isSyncing ? (
                <CircularProgress size={14} />
              ) : (
                "Fetch Cover (Open Library)"
              )}
            </Button>
            <Button onClick={handleUseEpubCover} disabled={isSyncing}>
              Use Epub Cover
            </Button>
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
