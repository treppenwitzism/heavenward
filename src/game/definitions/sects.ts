import type { ElementId, WeaponId } from "./innate";
import type { ItemAmount } from "../inventory";

export type SectAlignment = "righteous" | "neutral" | "demonic";

export interface RegionDef {
  id: string;
  name: string;
}

export const REGIONS: readonly RegionDef[] = [
  { id: "eastern_vale", name: "Eastern Vale" },
  { id: "southern_wilds", name: "Southern Wilds" },
  { id: "northern_peaks", name: "Northern Peaks" },
];

export function regionName(id: string): string {
  return REGIONS.find((r) => r.id === id)?.name ?? id;
}

export interface SectRankDef {
  id: string;
  name: string;
  minEarned: number;
}

export const SECT_RANKS: readonly SectRankDef[] = [
  { id: "outer", name: "Outer Disciple", minEarned: 0 },
  { id: "inner", name: "Inner Disciple", minEarned: 300 },
  { id: "core", name: "Core Disciple", minEarned: 1500 },
  { id: "elder", name: "Elder", minEarned: 6000 },
];

export interface SectRequirements {
  minRealmId?: string;
  element?: { id: ElementId; mastery: number };
  weapon?: WeaponId;
}

export interface SectEnvoy {
  name: string;
  title: string;
  dialogue: string;
  accept: string;
  decline: string;
  acceptReply: string;
  declineReply: string;
}

export interface SectShopEntry {
  itemId: string;
  amount: number;
  cost: number;
  minRank: number;
}

export interface SectDef {
  id: string;
  name: string;
  region: string;
  description: string;
  startsKnown: boolean;
  requirements: SectRequirements;
  envoy?: SectEnvoy;
  bossTasks: string[];
  shop: SectShopEntry[];
  realmIndex: number;
  elderArts?: string[];
  scale: number;
  alignment: SectAlignment;
  treasury: { items: ItemAmount[]; arts?: string[] };
}

const commonShop: SectShopEntry[] = [
  { itemId: "qi_pill", amount: 1, cost: 40, minRank: 0 },
  { itemId: "calming_incense", amount: 1, cost: 60, minRank: 0 },
  { itemId: "spirit_herb", amount: 10, cost: 30, minRank: 0 },
  { itemId: "mending_pill", amount: 1, cost: 50, minRank: 0 },
];

export const SECTS: readonly SectDef[] = [
  {
    id: "azure_cloud_pavilion",
    name: "Azure Cloud Pavilion",
    region: "eastern_vale",
    description: "PLACEHOLDER: A scholarly sect that prizes patience and balance.",
    startsKnown: true,
    realmIndex: 0,
    scale: 2,
    requirements: {},
    bossTasks: ["crimson_ridge_chief"],
    shop: [...commonShop, { itemId: "essence_water", amount: 2, cost: 120, minRank: 1 }],
    alignment: "righteous",
    treasury: { items: [{ id: "spirit_stone", amount: 1500 }, { id: "qi_pill", amount: 10 }, { id: "essence_water", amount: 6 }] },

  },
  {
    id: "iron_mountain_lodge",
    name: "Iron Mountain Lodge",
    region: "eastern_vale",
    description: "PLACEHOLDER: A blunt, hardy sect of mountain fighters.",
    startsKnown: true,
    realmIndex: 0,
    scale: 2,
    requirements: {},
    bossTasks: ["black_pine_gang"],
    shop: [...commonShop, { itemId: "essence_earth", amount: 2, cost: 120, minRank: 1 }],
    alignment: "neutral",
    treasury: { items: [{ id: "spirit_stone", amount: 1500 }, { id: "essence_earth", amount: 6 }, { id: "iron_monk_robe", amount: 1 }] },

  },
  {
    id: "verdant_spring_hall",
    name: "Verdant Spring Hall",
    region: "southern_wilds",
    description: "PLACEHOLDER: Healers and herbalists living among the spring forests.",
    startsKnown: true,
    realmIndex: 0,
    scale: 1,
    requirements: {},
    bossTasks: [],
    shop: [...commonShop, { itemId: "essence_wood", amount: 2, cost: 120, minRank: 1 }],
    alignment: "righteous",
    treasury: { items: [{ id: "spirit_stone", amount: 800 }, { id: "spirit_herb", amount: 60 }, { id: "mending_pill", amount: 10 }, { id: "essence_wood", amount: 4 }] },

  },
  {
    id: "crimson_flame_sect",
    name: "Crimson Flame Sect",
    region: "southern_wilds",
    description: "PLACEHOLDER: A proud sect of fire cultivators. They accept only the skilled.",
    startsKnown: false,
    realmIndex: 1,
    scale: 2,
    requirements: { minRealmId: "foundation", element: { id: "fire", mastery: 30 } },
    envoy: {
      name: "Ember Yan",
      title: "Crimson Flame Sect Disciple",
      dialogue: "PLACEHOLDER: I've watched how you move. The Crimson Flame Sect could use someone like you.",
      accept: "Tell me about the sect",
      decline: "Not interested",
      acceptReply: "PLACEHOLDER: Our hall is in the Southern Wilds. Reach Foundation and prove your fire, and the gates will open.",
      declineReply: "PLACEHOLDER: Ember Yan shrugs. \"The flame doesn't beg.\"",
    },
    bossTasks: [],
    shop: [...commonShop, { itemId: "essence_fire", amount: 2, cost: 120, minRank: 1 }],
    alignment: "demonic",
    treasury: { items: [{ id: "spirit_stone", amount: 3000 }, { id: "essence_fire", amount: 8 }, { id: "qi_pill", amount: 15 }] },

  },
  {
    id: "silent_blade_temple",
    name: "Silent Blade Temple",
    region: "northern_peaks",
    description: "PLACEHOLDER: A quiet temple devoted to the sword.",
    startsKnown: false,
    realmIndex: 1,
    scale: 1,
    requirements: { weapon: "sword" },
    envoy: {
      name: "Brother Wen",
      title: "Silent Blade Monk",
      dialogue: "PLACEHOLDER: You have the bones of a swordsman. The Temple has room for you.",
      accept: "Hear him out",
      decline: "Walk on",
      acceptReply: "PLACEHOLDER: The temple stands in the Northern Peaks. Bring a sword-born spirit and you will be welcome.",
      declineReply: "PLACEHOLDER: Brother Wen bows and falls silent.",
    },
    bossTasks: [],
    shop: [...commonShop, { itemId: "essence_metal", amount: 2, cost: 120, minRank: 1 }],
    alignment: "neutral",
    treasury: {
      items: [{ id: "spirit_stone", amount: 1200 }, { id: "essence_metal", amount: 6 }, { id: "saint_resting_blade", amount: 1 }],
      arts: ["saint_sword_echo"],
    },

  },
  {
    id: "frostpeak_order",
    name: "Frostpeak Order",
    region: "northern_peaks",
    description: "PLACEHOLDER: An old order that guards the high passes and hunts the Hollow Moon.",
    startsKnown: false,
    realmIndex: 2,
    scale: 3,
    requirements: { minRealmId: "core_formation", element: { id: "water", mastery: 40 } },
    envoy: {
      name: "Elder Xueyi",
      title: "Frostpeak Elder",
      dialogue: "PLACEHOLDER: The Order watches for strong cultivators. Perhaps we should talk.",
      accept: "Listen",
      decline: "Not now",
      acceptReply: "PLACEHOLDER: The Order sits high in the Northern Peaks. Come when you've reached Core Formation.",
      declineReply: "PLACEHOLDER: Elder Xueyi nods. \"The mountain is patient.\"",
    },
    bossTasks: ["hollow_moon_sect"],
    shop: [...commonShop, { itemId: "essence_water", amount: 2, cost: 100, minRank: 1 }],
    alignment: "righteous",
    treasury: { items: [{ id: "spirit_stone", amount: 6000 }, { id: "essence_water", amount: 10 }, { id: "spirit_silk_robe", amount: 1 }, { id: "qi_pill", amount: 20 }] },
  },
];

export function sectDef(id: string): SectDef {
  const sect = SECTS.find((s) => s.id === id);
  if (!sect) throw new Error(`Unknown sect: ${id}`);
  return sect;
}