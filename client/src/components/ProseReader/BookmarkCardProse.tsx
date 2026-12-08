import { useEffect, useState } from "react";
import { useParams } from "react-router";
import type { AppReader } from "./ProseReader";

// Redux
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "@/redux/store";
import { addLocationStack } from "@/redux/reducers/LocationStackReducer";

import type { BookmarkType } from "@/types/BookType";

import { IconButton, TextField, Typography } from "@mui/material";
import { BookmarkXIcon, TextCursorIcon } from "lucide-react";
import {
  removeBookmark,
  updateBookmark,
} from "@/redux/reducers/LibraryReducer";
import type { LibreRootState } from "@/types/LibreRootState";
import {
  addBookmarkSyncStack,
  removeBookmarkFromStack,
} from "@/redux/reducers/SyncReducer";

import "./BookmarkCardProse.css";
import type { ConsolidatedResource } from "@prose-reader/core";

interface BookmarkCardProseProps {
  bookmark: BookmarkType;
  handleNavigate: (href: string) => void;
  readerRef: React.RefObject<AppReader | null>;
}

export const BookmarkCardProse: React.FC<BookmarkCardProseProps> = ({
  bookmark,
  handleNavigate,
  readerRef,
}) => {
  const { id } = useParams();
  const dispatch = useDispatch<AppDispatch>();
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState<string>("");
  const authStatus = useSelector(
    (state: LibreRootState) => state.auth.authStatus,
  );
  const [page, setPage] = useState<ConsolidatedResource>();

  const handleSelectBookmark = () => {
    if (!isEditing) {
      dispatch(
        addLocationStack({
          title: bookmark.name,
          cfiLocation: bookmark.cfiLocation,
        }),
      );
      handleNavigate(bookmark.cfiLocation);
    }
  };

  const handleEdit = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.stopPropagation();
    setIsEditing(!isEditing);
  };

  const handleSetName = () => {
    if (authStatus === "offline") {
      dispatch(
        addBookmarkSyncStack({
          bookId: Number(id),
          id: bookmark.id,
          action: "update",
          cfiLocation: bookmark.cfiLocation,
          name: newName,
        }),
      );
    }
    dispatch(
      updateBookmark({
        bookId: Number(id),
        bookmark: {
          id: bookmark.id,
          name: newName,
          cfiLocation: bookmark.cfiLocation,
        },
      }),
    );
    setIsEditing(!isEditing);
  };

  const handleDeleteBookmark = (
    e: React.MouseEvent<HTMLButtonElement, MouseEvent>,
  ) => {
    e.stopPropagation();
    if (authStatus === "offline" && bookmark.id > 0) {
      dispatch(
        addBookmarkSyncStack({
          bookId: Number(id),
          id: bookmark.id,
          action: "delete",
          cfiLocation: bookmark.cfiLocation,
          name: bookmark.name,
        }),
      );
    } else if (authStatus === "offline" && bookmark.id <= 0) {
      dispatch(
        removeBookmarkFromStack({
          bookId: Number(id),
          id: bookmark.id,
          action: "delete",
          cfiLocation: bookmark.cfiLocation,
          name: bookmark.name,
        }),
      );
    }
    dispatch(removeBookmark({ bookId: Number(id), markId: bookmark.id }));
    setIsEditing(false);
  };

  useEffect(() => {
    const subscription = readerRef.current
      ?.locateResource({ cfi: bookmark.cfiLocation })
      .subscribe(({ meta }) => {
        setPage(meta);
        console.log(meta);
      });

    return () => subscription?.unsubscribe();
  }, [readerRef.current, bookmark.cfiLocation]);

  return (
    <div className="bookmarkCardContainer" onClick={handleSelectBookmark}>
      <div className="bookmarkCardData">
        <div>
          {!isEditing && <Typography variant="h6">{bookmark.name}</Typography>}
          {isEditing && (
            <TextField
              autoFocus
              label={bookmark.name}
              variant="standard"
              value={newName}
              placeholder="Bookmark Name"
              onChange={(e) => setNewName(e.target.value)}
              onBlur={handleSetName}
            />
          )}
        </div>
      </div>
      <div className="buttonContainer">
        <IconButton onClick={(e) => handleEdit(e)}>
          <TextCursorIcon color="var(--primary)" />
        </IconButton>
        <IconButton color="error" onClick={(e) => handleDeleteBookmark(e)}>
          <BookmarkXIcon />
        </IconButton>
      </div>
    </div>
  );
};
