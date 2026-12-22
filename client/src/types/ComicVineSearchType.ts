export interface ComicVineSearchType {
  bookId?: number;
  numResults: number;
  title: string;
  description?: string;
  seriesName?: string;
  seriesOrder?: string;
  publishDate?: string;
  comicVineId?: number;
  comicVineVolumeId?: number;
  comicVineSiteDetailUrl?: string;
  comicVineApiDetailUrl?: string;
  comicVineApiVolumeUrl?: string;
  comicVineSiteVolumeUrl?: string;
  comicVineCoverThumbUrl?: string;
  coverImage?: string;
}
