import type { CoverSizes } from "@/types/LocalSettingsType";

export type Device = "phone" | "tablet" | "desktop";

// Sets the bookCards per row for the size and device. phone does not use xs or xl
export const CARDS_PER_ROW: Record<Device, Record<CoverSizes, number>> = {
  phone: { xs: 0, s: 3, m: 2, lg: 1, xl: 0 },
  tablet: { xs: 6, s: 5, m: 4, lg: 3, xl: 2 },
  desktop: { xs: 10, s: 8, m: 6, lg: 4, xl: 3 },
};

// Safety Pixel prevents horizontal scrolling on ipad and iphone.
export const SAFETY_PX: Record<Device, Record<CoverSizes, number>> = {
  phone: { xs: 0, s: 3, m: 5, lg: 10, xl: 0 },
  tablet: { xs: 2, s: 2, m: 2, lg: 5, xl: 8 },
  desktop: { xs: 2, s: 2, m: 2, lg: 2, xl: 4 },
};

export const FONT_SCALES: Record<Device, Record<CoverSizes, number>> = {
  phone: { xs: 0, s: 0.6, m: 1, lg: 1.4, xl: 0 },
  tablet: { xs: 0.2, s: 0.6, m: 1, lg: 1.3, xl: 1.4 },
  desktop: { xs: 0.5, s: 0.8, m: 1, lg: 1.4, xl: 1.6 },
};

export const COLUMN_GAP: Record<Device, Record<CoverSizes, number>> = {
  phone: { xs: 0, s: 0.25, m: 0.6, lg: 1, xl: 0 },
  tablet: { xs: 0.6, s: 0.6, m: 0.8, lg: 1.0, xl: 1.4 },
  desktop: { xs: 0.7, s: 0.9, m: 1.1, lg: 1.2, xl: 1.4 },
};

export const ROW_GAP: Record<Device, Record<CoverSizes, number>> = {
  phone: { xs: 0, s: 0.25, m: 0.6, lg: 1, xl: 0 },
  tablet: { xs: 0.6, s: 0.6, m: 0.8, lg: 1.0, xl: 1.4 },
  desktop: { xs: 0.7, s: 0.9, m: 1.1, lg: 1.2, xl: 1.4 },
};

export const MIN_ICON_SIZE = 16;
export const BOTTOM_CONTROLS_POSITION: Record<
  Device,
  Record<CoverSizes, number>
> = {
  phone: { xs: 0, s: -12, m: -10, lg: -6, xl: 0 },
  tablet: { xs: -8, s: -8, m: -4, lg: 0, xl: 0 },
  desktop: { xs: -8, s: -8, m: -4, lg: 0, xl: 0 },
};

export const getDevice = (): Device => {
  const w = window.innerWidth;
  if (w < 600) return "phone";
  if (w < 1200) return "tablet";
  return "desktop";
};

export const getFontScale = (scale: CoverSizes) => {
  return FONT_SCALES[getDevice()][scale];
};

export const getBottomPositionScale = (scale: CoverSizes) => {
  return BOTTOM_CONTROLS_POSITION[getDevice()][scale];
};

export const getColumnGap = (scale: CoverSizes) => {
  return COLUMN_GAP[getDevice()][scale];
};

export const getRowGap = (scale: CoverSizes) => {
  return ROW_GAP[getDevice()][scale];
};
