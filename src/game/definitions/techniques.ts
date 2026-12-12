import type { ElementId } from "./innate";

export type TechniqueRarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "prismatic";

export interface InternalTechniqueDef {
  id: string;
  name: string;
  rarity: TechniqueRarity;
  element: ElementId | null; // null = neutral
  minRealmId: string;
  minMastery: number;        // mastery needed in `element` to start learning
  learnSeconds: number;      // time to learn at normal speed
  qiBonus: number;           // 0.15 = +15% Qi rate while equipped
  masteryPerHour: number;    // element mastery gained per hour while equipped
  upgradeStones: number;     // Spirit Stones for rank 1 -> 2; doubles each rank
}

// One common starter scripture per element, same numbers for each.
function starterScripture(element: ElementId, name: string): InternalTechniqueDef {
  return {
    id: `starter_${element}`,
    name,
    rarity: "common",
    element,
    minRealmId: "qi_refining",
    minMastery: 0,
    learnSeconds: 600,
    qiBonus: 0.15,
    masteryPerHour: 2,
    upgradeStones: 5,
  };
}

export const INTERNAL_TECHNIQUES: readonly InternalTechniqueDef[] = [
  {
    id: "breath_of_heaven_and_earth",
    name: "Breath of Heaven and Earth",
    rarity: "common",
    element: null,
    minRealmId: "qi_refining",
    minMastery: 0,
    learnSeconds: 300,
    qiBonus: 0.1,
    masteryPerHour: 0,
    upgradeStones: 3,
  },
  starterScripture("wood", "Verdant Spring Scripture"),
  starterScripture("fire", "Crimson Flame Scripture"),
  starterScripture("earth", "Mountain Root Scripture"),
  starterScripture("metal", "Golden Edge Scripture"),
  starterScripture("water", "Still Water Scripture"),
  starterScripture("thunder", "Rolling Thunder Scripture"),
  starterScripture("ice", "Frostveil Scripture"),
  starterScripture("wind", "Drifting Gale Scripture"),
  starterScripture("yin", "Moonshade Scripture"),
  starterScripture("yang", "Dawnlight Scripture"),
  {
    id: "azure_river_scripture",
    name: "Azure River Scripture",
    rarity: "rare",
    element: "water",
    minRealmId: "foundation",
    minMastery: 40,
    learnSeconds: 3600,
    qiBonus: 0.35,
    masteryPerHour: 0.5,
    upgradeStones: 25,
  },
];

export function techniqueDef(id: string): InternalTechniqueDef {
  const def = INTERNAL_TECHNIQUES.find((t) => t.id === id);
  if (!def) throw new Error(`Unknown technique: ${id}`);
  return def;
}