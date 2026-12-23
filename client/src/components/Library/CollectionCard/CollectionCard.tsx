import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router";

import type { SortedCollectionStateType } from "@/types/SortedCollectionStateType";
import type { LibreRootState } from "@/types/LibreRootState";
import { Typography } from "@mui/material";

interface CollectionCardProps {
  collection: SortedCollectionStateType;
}

export const CollectionCard: React.FC<CollectionCardProps> = ({
  collection,
}) => {
  const navigate = useNavigate();
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const [_, setIsHovering] = useState(false);
  const middleIndex = Math.floor(
    (collection.collectionBooks.slice(0, 5).length - 1) / 2,
  );
  const STRIP_WIDTH = 18;
  const VERTICAL_STEP = 2;

  const handleOpenCollection = () => {
    navigate(`/collection/${collection.collectionId}`);
  };

  return (
    <div
      onClick={handleOpenCollection}
      className="seriesCardContainer"
      style={{
        width: localSettings.libraryCoverSize.width,
        height: localSettings.libraryCoverSize.height,
      }}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => {
        setIsHovering(false);
      }}
      aria-label={collection.collectionTitle}
    >
      <div className="seriesInfoContainer">
        <div className="seriesText">
          <Typography
            sx={{
              textAlign: "center",
              fontWeight: "600",
            }}
          >
            {collection.collectionTitle}
          </Typography>
        </div>
        {localSettings.libraryCoverSize.height >= 210 && (
          <div className="seriesCoverContainer">
            {collection.collectionBooks.slice(0, 5).map((book, index) => {
              const distance = index - middleIndex;
              const isMiddle = distance === 0;
              const isBefore = distance < 0;
              const src = `data:${book.contentType};base64,${book.coverImage}`;

              if (isMiddle) {
                return (
                  <img
                    key={book.id}
                    src={src}
                    alt={book.title}
                    className="seriesCover-middle"
                  />
                );
              }

              if (isBefore) {
                return (
                  <img
                    key={book.id}
                    src={src}
                    className="seriesCover-before"
                    style={{
                      marginBottom: `${distance * VERTICAL_STEP}em`,
                      clipPath: `inset(0 calc((100% - ${STRIP_WIDTH}px) / 2))`,
                    }}
                  />
                );
              }

              return (
                <img
                  key={book.id}
                  src={src}
                  className="seriesCover-after"
                  style={{
                    marginTop: `${distance * VERTICAL_STEP}em`,
                    clipPath: `inset(0 calc((100% - ${STRIP_WIDTH}px) / 2))`,
                  }}
                />
              );
            })}
          </div>
        )}

        {localSettings.libraryCoverSize.height >= 210 && (
          <div className="seriesText">
            <Typography sx={{ textAlign: "center" }}>
              {collection.collectionBooks.length} Books
            </Typography>
          </div>
        )}
      </div>
    </div>
  );
};
