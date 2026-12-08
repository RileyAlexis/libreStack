import type { Dispatch, SetStateAction } from "react";
import { useParams } from "react-router";
import { useSelector } from "react-redux";
import type { LibreRootState } from "@/types/LibreRootState";

// Prose
import type { AppReader } from "./ProseReader";

// UI
import { Drawer, IconButton, Typography } from "@mui/material";
import { CircleXIcon } from "lucide-react";
import { BookmarkCardProse } from "./BookmarkCardProse";

import "./InReaderBookmarksDrawer.css";

interface InReaderBookmarksDrawerProps {
  readerRef: React.RefObject<AppReader | null>;
  isBookmarksOpen: boolean;
  setIsBookmarksOpen: Dispatch<SetStateAction<boolean>>;
}

export const InReaderBookmarksDrawer: React.FC<
  InReaderBookmarksDrawerProps
> = ({ readerRef, isBookmarksOpen, setIsBookmarksOpen }) => {
  const { id } = useParams();
  const bookmarks = useSelector(
    (state: LibreRootState) =>
      state.library.books.find((book) => book.id === Number(id))?.bookmarks,
  );

  const handleNavigate = (href: string) => {
    readerRef?.current?.navigation.goToCfi(href);
    setIsBookmarksOpen(false);
  };

  return (
    <Drawer
      open={isBookmarksOpen}
      onClose={setIsBookmarksOpen}
      anchor="right"
      sx={{
        paddingTop: "calc(env(safe-area-inset-top))",
        paddingRight: "0.5em",
      }}
    >
      <div className="closeButton">
        <IconButton
          size="small"
          onClick={() => setIsBookmarksOpen(false)}
          aria-label="close"
        >
          <CircleXIcon />
        </IconButton>
      </div>
      <div className="drawerBookmarksContainer">
        {bookmarks &&
          bookmarks?.length > 0 &&
          bookmarks?.map((mark) => (
            <BookmarkCardProse
              key={mark.cfiLocation}
              bookmark={mark}
              handleNavigate={handleNavigate}
              readerRef={readerRef}
            />
          ))}
        {!bookmarks ||
          (bookmarks.length === 0 && (
            <Typography variant="body1">
              No Bookmarks set for this book
            </Typography>
          ))}
      </div>
    </Drawer>
  );
};
