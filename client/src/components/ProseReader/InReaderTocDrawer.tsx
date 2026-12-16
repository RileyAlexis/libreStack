import { useEffect, useRef, Fragment } from "react";
import { createPortal } from "react-dom";
import type { LibreRootState } from "@/types/LibreRootState";
import { useSelector, useDispatch } from "react-redux";
import type { AppDispatch } from "@/redux/store";

// Prose
import type { Manifest } from "@prose-reader/core";

// UI
import { Typography } from "@mui/material";
import { themeByReadingTheme } from "./Helpers/themeByReadingTheme";

import "./InReaderTocDrawer.css";
import { closeTocDrawer } from "@/redux/reducers/ReaderUiDrawers";

const SWIPE_THRESHOLD = 60;
type TocItem = NonNullable<Manifest["nav"]>["toc"][number];

interface InReaderTocDrawerProps {
  toc: NonNullable<Manifest["nav"]>["toc"];
  handleGoToToc: (title: string, href: string) => void;
}

export const InReaderTocDrawer: React.FC<InReaderTocDrawerProps> = ({
  toc,
  handleGoToToc,
}) => {
  const mountNode = document.body;
  const dispatch = useDispatch<AppDispatch>();
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const isTocOpen = useSelector(
    (state: LibreRootState) => state.readerUiDrawers.isTocOpen,
  );
  const theme = themeByReadingTheme[appSettings.readingTheme];

  const goToItem = (e: React.MouseEvent<HTMLElement>, tocLine: TocItem) => {
    e.stopPropagation();
    dispatch(closeTocDrawer());
    handleGoToToc(tocLine.title, tocLine.href);
  };

  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;

    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (dx < -SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      dispatch(closeTocDrawer());
    }
  };

  //! Debug
  useEffect(() => {
    console.log("toc", toc);
  }, [toc]);
  // ! End Debug

  return createPortal(
    <div
      className={`tocDrawerContainer ${isTocOpen ? "isVisible" : ""}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="tocContentContainer">
        <div
          className="tocLineContainer"
          style={{
            background: theme.readerBackground,
            textAlign: "center",
            borderRadius: "10px",
            marginBottom: "1.5em",
            border: `2px solid ${theme.borderRingColor}`,
          }}
        >
          <Typography
            variant="body1"
            style={{
              color: theme.lightText,
              fontWeight: 800,
              fontFamily: appSettings.readingFont.value,
              fontSize: `${localSettings.readingFontSize}pt`,
            }}
          >
            Table of Contents
          </Typography>
        </div>
        {toc.map((tocLine, i) => (
          <Fragment key={i}>
            <div
              className="tocLineContainer"
              style={{
                background: theme.readerBackground,
                border: `2px solid ${theme.borderRingColor}`,
              }}
              onClick={(e) => goToItem(e, tocLine)}
            >
              <Typography
                style={{
                  color: theme.lightText,
                  fontFamily: appSettings.readingFont.value,
                  fontSize: `${localSettings.readingFontSize}px`,
                }}
              >
                {tocLine.title}
              </Typography>
            </div>
            {tocLine.contents.map((subLine, j) => (
              <div
                key={j}
                className="tocSubLineContainer"
                style={{
                  background: theme.readerBackground,
                  border: `2px solid ${theme.borderRingColor}`,
                }}
                onClick={(e) => goToItem(e, subLine)}
              >
                <Typography
                  style={{
                    color: theme.lightText,
                    fontFamily: appSettings.readingFont.value,
                    fontSize: `${localSettings.readingFontSize}px`,
                  }}
                >
                  {subLine.title}
                </Typography>
              </div>
            ))}
          </Fragment>
        ))}
      </div>
    </div>,
    mountNode,
  );
};
