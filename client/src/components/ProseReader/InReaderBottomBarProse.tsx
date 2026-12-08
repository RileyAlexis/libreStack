import { useEffect, useState } from "react";
import type { BookType } from "@/types/BookType";

// Prose
import type { Manifest } from "@prose-reader/core";
import type { AppReader } from "./ProseReader";

// UI
import { Typography, Button } from "@mui/material";
import { BookBookmarkIcon, PanelLeftOpenIcon } from "lucide-react";

// Components
import { InReaderTocDrawer } from "./InReaderTocDrawer";

import "../Reader/InReaderBottomBar.css";
import { InReaderBookmarksDrawer } from "./InReaderBookmarksDrawer";

interface InReaderBottomBarProseProps {
  bookInfo: {
    title: string;
    chapterTitle: string;
    chapterPage: number;
    chapterPages: number;
    bookPercent: number;
  };
  toc: NonNullable<Manifest["nav"]>["toc"];
  readerRef: React.RefObject<AppReader | null>;
  book: BookType | undefined;
}

export const InReaderBottomBarProse: React.FC<InReaderBottomBarProseProps> = ({
  bookInfo,
  toc,
  book,
  readerRef,
}) => {
  const isSmallScreen = window.innerWidth <= 450;
  const [isTocOpen, setIsTocOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);

  // ! Debug
  //   useEffect(() => {
  //     console.log("book", book);
  //   }, [book]);

  //   useEffect(() => {
  //     console.log("bookInfo", bookInfo);
  //   }, [bookInfo]);
  // ! End Debug

  const handleOpenDrawer = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsTocOpen(true);
  };

  const handleOpenBookmarks = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsBookmarksOpen(true);
  };

  return (
    <div className="inReaderBottomBar">
      <div className="inReaderBottomBarContent">
        <Button
          variant="text"
          size="small"
          onClick={(e) => handleOpenDrawer(e)}
          aria-label="Open Spine"
        >
          <PanelLeftOpenIcon size={32} />
        </Button>
        <div className="inReaderBottomBarText">
          {!isSmallScreen && (
            <div className="inReaderBottomBarProgress">
              <Typography>
                Page {bookInfo.chapterPage} of {bookInfo.chapterPages} in
                chapter
              </Typography>

              <Typography>{bookInfo.bookPercent}% through book</Typography>
            </div>
          )}
          {!isSmallScreen && (
            <div className="inReaderBottomBarInfo">
              <Typography>{book?.title}</Typography>
            </div>
          )}

          {isSmallScreen && (
            <div className="inReaderBottomBarProgress">
              <Typography variant="caption">
                {bookInfo.chapterPage}/{bookInfo.chapterPages}
              </Typography>

              <Typography variant="caption">
                {bookInfo.bookPercent}% through book
              </Typography>
            </div>
          )}
        </div>
        <Button
          variant="text"
          size="small"
          onClick={(e) => handleOpenBookmarks(e)}
          aria-label="Open Bookmakrs"
        >
          <BookBookmarkIcon size={32} />
        </Button>
      </div>
      <InReaderTocDrawer
        book={book}
        toc={toc}
        readerRef={readerRef}
        isTocOpen={isTocOpen}
        setIsTocOpen={setIsTocOpen}
      />
      <InReaderBookmarksDrawer
        readerRef={readerRef}
        setIsBookmarksOpen={setIsBookmarksOpen}
        isBookmarksOpen={isBookmarksOpen}
      />
    </div>
  );
};
