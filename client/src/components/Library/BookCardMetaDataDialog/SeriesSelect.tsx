import { useState } from "react";
import {
  Box,
  Button,
  MenuItem,
  Select,
  TextField,
  Tooltip,
} from "@mui/material";
import { Plus } from "lucide-react";
import type { SeriesType } from "@/types/BookType";

interface SeriesSelectProps {
  value: string;
  seriesList: SeriesType[];
  onCommit: (title: string) => void;
}

export const SeriesSelect: React.FC<SeriesSelectProps> = ({
  value,
  seriesList,
  onCommit,
}) => {
  // null = showing the dropdown, string = typing a new series name
  const [newName, setNewName] = useState<string | null>(null);

  if (newName !== null) {
    return (
      <Box className="seriesSelectorContainer">
        <div className="seriesSelectorBox">
          <TextField
            autoFocus
            fullWidth
            size="small"
            placeholder="New series name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onBlur={() => {
              onCommit(newName);
              setNewName(null);
            }}
            onKeyDown={(e) => {
              // Enter saves through onBlur, so there is only one save path
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") setNewName(null);
            }}
          />
        </div>
        <Tooltip title="Clear">
          <Button
            variant="contained"
            size="medium"
            // keep focus on the input so cancelling doesn't save first
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setNewName(null)}
          >
            <Plus style={{ transform: "rotate(45deg)" }} />
          </Button>
        </Tooltip>
      </Box>
    );
  }

  return (
    <Box className="seriesSelectorContainer">
      <div className="seriesSelectorBox">
        <Select
          fullWidth
          size="small"
          displayEmpty
          value={value}
          onChange={(e) => onCommit(e.target.value)}
          renderValue={(selected) => selected || "Series"}
        >
          {seriesList.map((item) => (
            <MenuItem key={item.id} value={item.seriesTitle}>
              {item.seriesTitle}
            </MenuItem>
          ))}
        </Select>
      </div>
      <Tooltip title="Add New Series">
        <Button
          variant="contained"
          size="medium"
          onClick={() => setNewName(value)}
        >
          <Plus />
        </Button>
      </Tooltip>
    </Box>
  );
};
