export interface LocalSettingsType {
  keepAwake: number;
  readingMargins: ReadingMarginsType;
  readingMarginsProse: ReadingMarginsProse;
  isSideMarginsLinked: boolean;
  isTopMarginsLinked: boolean;
  libraryCoverSize: LibraryCoverSize;
  lineHeight: number;
  readingFontSize: number;
  wordSpacing: number | "normal";
  letterSpacing: number | "normal";
  justification: "left" | "full" | "right";
  useEpubJs: boolean;
  totalPages: TotalPagesCalc[];
}

export interface TotalPagesCalc {
  bookId: number;
  totalPages: number;
  pagesPerItem: number[];
  layoutKey: string;
}

export interface ReadingMarginsType {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

export interface ReadingMarginsProse {
  vertical: number;
  horizontal: number;
}

export interface LibraryCoverSize {
  width: number;
  height: number;
  selected: CoverSizes;
}

export type CoverSizes = "xs" | "s" | "m" | "lg" | "xl";
