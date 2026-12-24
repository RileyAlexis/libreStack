import { shallowEqual, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router";
import { useMemo, useEffect } from "react";

// Redux
import { LibraryHeaderControls } from "../LibraryHeaderControls";
import { selectCollectionOrder } from "@/redux/Selectors/LibrarySelector";
import type { LibreRootState } from "@/types/LibreRootState";

// Components
import { BookCard } from "../BookCard/BookCard";

import {
  getFontScale,
  MIN_ICON_SIZE,
  getBottomPositionScale,
  getColumnGap,
  getRowGap,
} from "../deviceSettings";

export const CollectionBooks: React.FC = () => {
  const { collectionId } = useParams();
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
    if (sortedCollectionBooks.length === 0) {
      navigate("/library");
    }
  }, []);

  const sortBy = useSelector(
    (state: LibreRootState) => state.appSettings.libraryLayout.sortBy,
  );

  const collectionBooks = useSelector(
    (state: LibreRootState) =>
      state.library.books.filter((b) =>
        b.collections.some((c) => c.id === Number(collectionId)),
      ),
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

  const sortedCollectionBooks = useMemo(() => {
    const visible = collectionBooks.filter(
      (book) =>
        (!showOnlyDownloaded ||
          downloadsByBookId[String(book.id)]?.status === "downloaded") &&
        (showCompleted || !book.readingProgress?.isComplete),
    );
    return selectCollectionOrder(visible, sortBy);
  }, [
    collectionBooks,
    sortBy,
    showOnlyDownloaded,
    showCompleted,
    downloadsByBookId,
  ]);

  return (
    <div className="libraryContainer">
      <LibraryHeaderControls collectionBooks={sortedCollectionBooks} />
      <div
        className="booksContainer"
        style={{
          columnGap: `${columnGap}em`,
          rowGap: `${rowGap}em`,
        }}
      >
        {sortedCollectionBooks &&
          sortedCollectionBooks.map((book) => (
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
