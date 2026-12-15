import { useState } from "react";
import { useParams } from "react-router";

// Redux
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "@/redux/store";
import type { BookmarkType } from "@/types/BookType";
import type { LibreRootState } from "@/types/LibreRootState";

// UI
import { IconButton, TextField, Typography } from "@mui/material";
import {
  BookmarkXIcon,
  TextCursorIcon,
  TextCursorInputIcon,
} from "lucide-react";

// Actions
import {
  removeBookmark,
  updateBookmark,
} from "@/redux/reducers/LibraryReducer";
import {
  addBookmarkSyncStack,
  removeBookmarkFromStack,
} from "@/redux/reducers/SyncReducer";

import "./BookmarkCardProse.css";
import type { CustomProseTheme } from "./customThemes";

interface BookmarkCardProseProps {
  bookmark: BookmarkType;
  handleGoToBookmark: (title: string, href: string) => void;
  theme: CustomProseTheme;
}

export const BookmarkCardProse: React.FC<BookmarkCardProseProps> = ({
  bookmark,
  handleGoToBookmark,
  theme,
}) => {
  const { id } = useParams();
  const dispatch = useDispatch<AppDispatch>();
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState<string>("");
  const authStatus = useSelector(
    (state: LibreRootState) => state.auth.authStatus,
  );
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );

  const handleSelectBookmark = () => {
    if (!isEditing) {
      handleGoToBookmark(bookmark.name, bookmark.cfiLocation);
    }
  };

  const handleEdit = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.stopPropagation();
    setNewName(bookmark.name);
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

  const textStyle = {
    color: theme.lightText,
    fontFamily: appSettings.readingFont.value,
    fontSize: `${localSettings.readingFontSize}px`,
  };

  return (
    <div className="bookmarkCardContainerProse" onClick={handleSelectBookmark}>
      <div className="bookmarkCardDataProse">
        {!isEditing && (
          <Typography variant="body1" style={textStyle}>
            {bookmark.name}
          </Typography>
        )}
        {isEditing && (
          <TextField
            autoFocus
            fullWidth
            variant="standard"
            value={newName}
            placeholder="Bookmark Name"
            onChange={(e) => setNewName(e.target.value)}
            onBlur={handleSetName}
            slotProps={{
              input: { style: textStyle },
              htmlInput: { style: { padding: 0, lineHeight: 1.5 } },
            }}
          />
        )}
      </div>
      <div className="bookmarkButtonContainerProse">
        <IconButton onClick={(e) => handleEdit(e)}>
          <TextCursorInputIcon color="var(--primary)" size={24} />
        </IconButton>
        <IconButton color="error" onClick={(e) => handleDeleteBookmark(e)}>
          <BookmarkXIcon size={24} />
        </IconButton>
      </div>
    </div>
  );
};
