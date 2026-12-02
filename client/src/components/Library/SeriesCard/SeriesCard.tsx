import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router";

import type { SortedBookStateType } from "@/types/SortedStateBookType";
import type { LibreRootState } from "@/types/LibreRootState";

import "./SeriesCard.css";
import { Typography } from "@mui/material";

interface SeriesCardProps {
  series: SortedBookStateType;
}

export const SeriesCard: React.FC<SeriesCardProps> = ({ series }) => {
  const navigate = useNavigate();
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const [_, setIsHovering] = useState(false);
  const middleIndex = Math.floor(
    (series.seriesBooks.slice(0, 5).length - 1) / 2,
  );
  const STRIP_WIDTH = 18;
  const VERTICAL_STEP = 2;

  const handleOpenSeries = () => {
    navigate(`/series/${series.seriesId}`);
  };

  return (
    <div
      onClick={handleOpenSeries}
      className="seriesCardContainer"
      style={{
        width: localSettings.libraryCoverSize.width,
        height: localSettings.libraryCoverSize.height,
      }}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => {
        setIsHovering(false);
      }}
      aria-label={series.sortedTitle}
    >
      <div className="seriesInfoContainer">
        <div className="seriesText">
          <Typography
            sx={{
              textAlign: "center",
              fontWeight: "600",
            }}
            // style={{ fontSize: `${1 * coverMultiplier}rem` }}
          >
            {series.sortedTitle}
          </Typography>
        </div>
        {localSettings.libraryCoverSize.height >= 210 && (
          <div className="seriesCoverContainer">
            {series.seriesBooks.slice(0, 5).map((book, index) => {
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
              {series.sortedAuthor}
            </Typography>
          </div>
        )}
      </div>
    </div>
  );
};
