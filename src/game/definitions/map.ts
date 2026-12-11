export type LocationKind = "sect" | "boss" | "realm" | "abode";
export type MarkerTone = "peaceful" | "hostile" | "special" | "unknown";

export interface MapSpot {
  x: number;
  y: number;
}

export const MAP_WIDTH = 640;
export const MAP_HEIGHT = 360;

export const BOSS_REGION: Record<string, string> = {
  crimson_ridge_chief: "eastern_vale",
  black_pine_gang: "southern_wilds",
  hollow_moon_sect: "northern_peaks",
};
export const REALM_REGION: Record<string, string> = {
  sword_saint_cave: "eastern_vale",
};

export const SPOTS: Record<string, MapSpot> = {};

export const ABODE_SPOT: MapSpot = { x: 320, y: 320 };

export function gridSpot(index: number): MapSpot {
  return { x: 100 + (index % 4) * 150, y: 80 + Math.floor(index / 4) * 100 };
}