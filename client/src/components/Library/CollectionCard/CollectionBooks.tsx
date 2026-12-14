import { useSelector } from "react-redux";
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

  const collectionBooks = useSelector((state: LibreRootState) =>
    state.library.books.filter((b) =>
      b.collections.some((c) => c.id === Number(collectionId)),
    ),
  );

  const sortedCollectionBooks = useMemo(() => {
    return selectCollectionOrder(collectionBooks, sortBy);
  }, [collectionBooks, sortBy]);

  return (
    <div className="libraryContainer">
      <LibraryHeaderControls collectionBooks={collectionBooks} />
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
