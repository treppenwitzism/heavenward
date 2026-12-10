import type { ElementId, WeaponId } from "./innate";
import type { TechniqueRarity } from "./techniques";

export interface ExternalTechniqueDef {
  id: string;
  name: string;
  rarity: TechniqueRarity;
  weapon: WeaponId;
  element: ElementId | null;
  minRealmId: string;
  minMastery: number;
  learnSeconds: number;
  basePower: number;
  qiCost: number;
  inheritanceOnly?: boolean;
}

function basicForm(weapon: WeaponId, name: string): ExternalTechniqueDef {
  return {
    id: `basic_${weapon}`,
    name,
    rarity: "common",
    weapon,
    element: null,
    minRealmId: "qi_refining",
    minMastery: 0,
    learnSeconds: 900,
    basePower: 0.1,
    qiCost: 15,
  };
}

export const EXTERNAL_TECHNIQUES: readonly ExternalTechniqueDef[] = [
  basicForm("fist", "Iron Palm Strike"),
  basicForm("sword", "Sparrow Sword Form"),
  basicForm("saber", "Tiger Cleaving Saber"),
  basicForm("staff", "Mountain Guard Staff"),
  basicForm("spear", "Piercing Dragon Spear"),
  basicForm("dagger", "Shadow Step Dagger"),
  basicForm("fan", "Gentle Breeze Fan"),
  basicForm("brush", "Ink Seal Brush"),
  basicForm("zither", "Calm Heart Zither"),
  {
    id: "azure_tide_sword",
    name: "Azure Tide Sword",
    rarity: "uncommon",
    weapon: "sword",
    element: "water",
    minRealmId: "foundation",
    minMastery: 20,
    learnSeconds: 2400,
    basePower: 0.2,
    qiCost: 30,
  },
  {
    id: "crimson_flame_fist",
    name: "Crimson Flame Fist",
    rarity: "uncommon",
    weapon: "fist",
    element: "fire",
    minRealmId: "foundation",
    minMastery: 20,
    learnSeconds: 2400,
    basePower: 0.2,
    qiCost: 30,
  },
  {
    id: "thunderclap_spear",
    name: "Thunderclap Spear",
    rarity: "uncommon",
    weapon: "spear",
    element: "thunder",
    minRealmId: "foundation",
    minMastery: 20,
    learnSeconds: 2400,
    basePower: 0.2,
    qiCost: 30,
  },
  {
    id: "saint_sword_echo",
    name: "Saint's Echo Sword",
    rarity: "rare",
    weapon: "sword",
    element: null,
    minRealmId: "foundation",
    minMastery: 0,
    learnSeconds: 1,
    basePower: 0.35,
    qiCost: 45,
    inheritanceOnly: true,
  },
];

export function externalTechniqueDef(id: string): ExternalTechniqueDef {
  const def = EXTERNAL_TECHNIQUES.find((t) => t.id === id);
  if (!def) throw new Error(`Unknown external technique: ${id}`);
  return def;
}