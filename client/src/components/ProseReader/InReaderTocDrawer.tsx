import { type Dispatch, type SetStateAction } from "react";

// import type { BookType } from "@/types/BookType";

// Prose
import type { Manifest } from "@prose-reader/core";

// UI
import { Button, Drawer, IconButton } from "@mui/material";
import { CircleXIcon } from "lucide-react";

import "./InReaderTocDrawer.css";

interface InReaderTocDrawerProps {
  toc: NonNullable<Manifest["nav"]>["toc"];
  handleGoToToc: (title: string, href: string) => void;
  isTocOpen: boolean;
  setIsTocOpen: Dispatch<SetStateAction<boolean>>;
}

export const InReaderTocDrawer: React.FC<InReaderTocDrawerProps> = ({
  toc,
  handleGoToToc,
  isTocOpen,
  setIsTocOpen,
}) => {
  return (
    <Drawer
      open={isTocOpen}
      onClose={setIsTocOpen}
      anchor="left"
      sx={{
        paddingTop: "calc(env(safe-area-inset-top))",
        paddingRight: "0.5em",
      }}
    >
      <div className="closeButton">
        <IconButton
          size="small"
          onClick={() => setIsTocOpen(false)}
          aria-label="close"
        >
          <CircleXIcon />
        </IconButton>
      </div>
      <div className="drawerContent">
        <div className="drawerTableOfContents">
          {toc.map((item) => (
            <Button
              variant="text"
              color="inherit"
              onClick={(e) => {
                e.preventDefault();
                handleGoToToc(item.title, item.href);
                setIsTocOpen(false);
              }}
            >
              {item.title}
            </Button>
          ))}
        </div>
      </div>
    </Drawer>
  );
};
