import type { BookType } from "@/types/BookType";

export type EditableField = Exclude<keyof BookType, "series" | "seriesId">;

export type FieldConfig =
  | { kind: "series" }
  | { kind: "seriesTotal" }
  | { kind: "text"; id: EditableField; label: string }
  | { kind: "textarea"; id: EditableField; label: string };

export const FIELD_ORDER: FieldConfig[] = [
  { kind: "text", id: "title", label: "Title" },
  { kind: "text", id: "author", label: "Author" },
  { kind: "series" },
  { kind: "text", id: "seriesOrder", label: "Series Order" },
  { kind: "seriesTotal" },
  { kind: "text", id: "publisher", label: "Publisher" },
  { kind: "text", id: "publishDate", label: "Published Date" },
  { kind: "textarea", id: "description", label: "Description" },
  { kind: "text", id: "isbn", label: "ISBN" },
  { kind: "text", id: "isbn13", label: "ISBN-13" },
  { kind: "text", id: "lccn", label: "LCCN" },
  { kind: "text", id: "openLibraryWorkId", label: "Open Library Work ID" },
  {
    kind: "text",
    id: "openLibraryEditionId",
    label: "Open Library Edition ID",
  },
  { kind: "text", id: "openLibraryAuthorId", label: "Open Library Author ID" },
  { kind: "text", id: "openLibraryCoverId", label: "Open Library Cover ID" },
  { kind: "text", id: "wikidataId", label: "Wikidata ID" },
  { kind: "text", id: "wikidataAuthorId", label: "Wikidata Author Id" },
  { kind: "text", id: "wikiAuthorURL", label: "Wikidata Author URL" },
  { kind: "text", id: "oclcWorldCat", label: "OCLC WorldCat" },
  { kind: "text", id: "comicVineId", label: "Comic Vine Id" },
  {
    kind: "text",
    id: "comicVineSiteDetailUrl",
    label: "Comic Vine Detail URL",
  },
  {
    kind: "text",
    id: "comicVineSiteVolumeUrl",
    label: "Comic Vine Volume URL",
  },
  { kind: "text", id: "comicVineCoverUrl", label: "Comic Vine Cover URL" },
  { kind: "text", id: "comicVineVolumeId", label: "Comic Vine Volume Id" },
];
