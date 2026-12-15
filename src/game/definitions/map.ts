export type LocationKind =
  | "sect" | "boss" | "realm" | "abode"
  | "village" | "cave" | "ruin" | "shrine";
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

export const SPOTS: Record<string, MapSpot> = {
  "sect:azure_cloud_pavilion": { x: 100, y: 86 },
  "sect:iron_mountain_lodge": { x: 291, y: 132 },
  "boss:crimson_ridge_chief": { x: 387, y: 37 },
  "realm:sword_saint_cave": { x: 582, y: 199 },
  "abode:eastern_vale": { x: 148, y: 230 },
  "sect:verdant_spring_hall": { x: 185, y: 166 },
  "sect:crimson_flame_sect": { x: 525, y: 98 },
  "boss:black_pine_gang": { x: 501, y: 237 },
  "abode:southern_wilds": { x: 313, y: 199 },
  "abode:northern_peaks": { x: 495, y: 225 },
  "boss:hollow_moon_sect": { x: 566, y: 146 },
  "sect:frostpeak_order": { x: 372, y: 25 },
  "sect:silent_blade_temple": { x: 146, y: 106 },
  "place:stonebridge": { x: 429, y: 167 },
  "place:frostgate_hamlet": { x: 338, y: 115 },
  "place:willow_ford": { x: 366, y: 209 },
  "place:echoing_cave": { x: 60, y: 138 },
  "place:weeping_willow_shrine": { x: 473, y: 102 },
  "place:broken_watchtower": { x: 244, y: 114 },
  "place:frozen_hollow": { x: 160, y: 284 },
};

export const ABODE_SPOT: MapSpot = { x: 320, y: 320 };

export function gridSpot(index: number): MapSpot {
  return { x: 100 + (index % 4) * 150, y: 80 + Math.floor(index / 4) * 100 };
}