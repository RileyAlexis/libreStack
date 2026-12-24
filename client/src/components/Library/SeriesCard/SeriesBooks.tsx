import { useMemo, useEffect } from "react";
import { shallowEqual, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router";

import {
  getFontScale,
  MIN_ICON_SIZE,
  getBottomPositionScale,
  getColumnGap,
  getRowGap,
} from "../deviceSettings";

// Redux
import { sortSeriesBooks } from "@/redux/Selectors/LibrarySelector";
import type { LibreRootState } from "@/types/LibreRootState";

// Components
import { LibraryHeaderControls } from "../LibraryHeaderControls";
import { BookCard } from "../BookCard/BookCard";

export const SeriesBooks: React.FC = () => {
  const { seriesId } = useParams();
  const navigate = useNavigate();
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const fontScale = getFontScale(localSettings.libraryCoverSize.selected);

  const iconSize = Math.max(
    MIN_ICON_SIZE,
    24 * getFontScale(localSettings.libraryCoverSize.selected),
  );

  const bottomControlsPosition = getBottomPositionScale(
    localSettings.libraryCoverSize.selected,
  );
  const columnGap = getColumnGap(localSettings.libraryCoverSize.selected);
  const rowGap = getRowGap(localSettings.libraryCoverSize.selected);

  useEffect(() => {
    if (sortedSeriesBooks.length === 0) {
      navigate("/library");
    }
  }, []);

  const sortBy = useSelector(
    (state: LibreRootState) => state.appSettings.libraryLayout.sortBy,
  );

  const seriesBooks = useSelector(
    (state: LibreRootState) =>
      state.library.books.filter((b) => b.seriesId === Number(seriesId)),
    shallowEqual,
  );

  const showOnlyDownloaded = useSelector(
    (state: LibreRootState) =>
      state.appSettings.libraryLayout.showOnlyDownloaded,
  );
  const showCompleted = useSelector(
    (state: LibreRootState) => state.appSettings.libraryLayout.showCompleted,
  );
  const downloadsByBookId = useSelector(
    (state: LibreRootState) => state.downloads.byBookId,
  );

  const sortedSeriesBooks = useMemo(() => {
    const copy = seriesBooks.filter(
      (book) =>
        (!showOnlyDownloaded ||
          downloadsByBookId[String(book.id)]?.status === "downloaded") &&
        (showCompleted || !book.readingProgress?.isComplete),
    );
    sortSeriesBooks(copy, sortBy);
    return copy;
  }, [
    seriesBooks,
    sortBy,
    showOnlyDownloaded,
    showCompleted,
    downloadsByBookId,
  ]);

  return (
    <div className="libraryContainer">
      <LibraryHeaderControls seriesBooks={sortedSeriesBooks} />
      <div
        className="booksContainer"
        style={{
          columnGap: `${columnGap}em`,
          rowGap: `${rowGap}em`,
        }}
      >
        {sortedSeriesBooks &&
          sortedSeriesBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              bottomControlsPosition={bottomControlsPosition}
              fontScale={fontScale}
              iconSize={iconSize}
            />
          ))}
      </div>
    </div>
  );
};
