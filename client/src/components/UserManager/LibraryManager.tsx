import { useState, type SetStateAction } from "react";
import { useDispatch } from "react-redux";
import { runSnack } from "@/redux/reducers/SnackReducer";
import { api } from "@/utils/api";
import { formatStorageSize } from "@/utils/formatter";
import type { UserManagerLibraryType, UserManagerType } from "@/types/UserType";
import type { AppDispatch } from "@/redux/store";
import {
  IconButton,
  TextField,
  Tooltip,
  Typography,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  Button,
} from "@mui/material";
import { TrashIcon, XIcon, PencilLine } from "lucide-react";

import "./LibraryManager.css";

interface LibraryManagerProps {
  library: UserManagerLibraryType;
  user: UserManagerType;
  setIsDeleteOpen: React.Dispatch<SetStateAction<boolean>>;
  setLibraryToDelete: React.Dispatch<
    SetStateAction<UserManagerLibraryType | undefined>
  >;
  setUsers: React.Dispatch<React.SetStateAction<UserManagerType[] | undefined>>;
}

export const LibraryManager: React.FC<LibraryManagerProps> = ({
  library,
  user,
  setIsDeleteOpen,
  setLibraryToDelete,
  setUsers,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const [newPath, setNewPath] = useState<string>(library.libraryPath);
  const [newName, setNewName] = useState<string>(library.name);
  const [isEditingLibrary, setIsEditingLibrary] = useState(false);

  const handleOpenDelete = () => {
    setLibraryToDelete(library);
    setIsDeleteOpen(true);
  };

  const handleSaveLibrary = () => {
    setIsEditingLibrary(false);
    api
      .post("Library/UpdateLibrary", {
        userId: user.id,
        libraryId: library.id,
        libraryName: newName,
        libraryPath: newPath,
      })
      .then(() => {
        dispatch(
          runSnack({
            isOpen: true,
            severity: "success",
            description: `Library ${newName} updated`,
          }),
        );
        setUsers((prev) =>
          prev?.map((item) =>
            item.id === user.id
              ? {
                  ...item,
                  libraries: item.libraries.map((lib) =>
                    lib.id === library.id
                      ? { ...lib, name: newName, libraryPath: newPath }
                      : lib,
                  ),
                }
              : item,
          ),
        );
      })
      .catch((error) => {
        console.error(error.response.data.error);
        dispatch(
          runSnack({
            isOpen: true,
            severity: "error",
            description: `Error modifying library: ${error.response.data.error}`,
          }),
        );
      });
  };

  return (
    <div className="libraryManagerContainer">
      <Typography variant="h6" style={{ gridColumn: "1 / span 3" }}>
        Title: {library.name}
      </Typography>
      <Typography variant="h6" style={{ gridColumn: "4 / span 3" }}>
        Book Count: {library.bookCount}
      </Typography>
      <Typography variant="h6" style={{ gridColumn: "8 / span 3" }}>
        Size: {formatStorageSize(library.storageSizeKb)}
      </Typography>
      <Typography
        variant="h6"
        style={{ gridColumn: "1 / span 12", gridRow: "2" }}
      >
        Path: {library.libraryPath}
      </Typography>
      <Tooltip title="Edit Library">
        <IconButton
          color="primary"
          sx={{
            gridColumn: "12",
            gridRow: "1",
          }}
          onClick={() => setIsEditingLibrary(true)}
        >
          <PencilLine size={24} />
        </IconButton>
      </Tooltip>
      <Tooltip title="Delete Library">
        <IconButton
          color="error"
          sx={{
            gridColumn: "12",
            gridRow: "2",
          }}
          onClick={handleOpenDelete}
        >
          <TrashIcon size={24} />
        </IconButton>
      </Tooltip>

      <Dialog
        open={isEditingLibrary}
        onClose={() => setIsEditingLibrary(false)}
        fullWidth
      >
        <DialogContent>
          <IconButton
            onClick={() => setIsEditingLibrary(false)}
            sx={{ position: "absolute", top: 8, right: 8 }}
          >
            <XIcon size={18} />
          </IconButton>
          <DialogTitle>
            <Typography variant="h5" style={{ margin: "1em" }}>
              Editing {library.name}
            </Typography>
          </DialogTitle>
          <div className="libraryManagerEditContainer">
            <Typography variant="body1">Edit Library Name:</Typography>
            <TextField
              id="renameLibrary"
              placeholder={library.name}
              fullWidth
              variant="outlined"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />

            <Typography variant="body1">Edit Library Path:</Typography>
            <TextField
              id="editPath"
              placeholder={library.libraryPath}
              fullWidth
              variant="outlined"
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
            />
          </div>
        </DialogContent>
        <DialogActions>
          <Button autoFocus onClick={() => setIsEditingLibrary(false)}>
            Cancel
          </Button>
          <Button onClick={handleSaveLibrary}>Confirm</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};
