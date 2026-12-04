export const ELEMENT_IDS = [
  "wood", "fire", "earth", "metal", "water",
  "thunder", "ice", "wind",
  "yin", "yang",
] as const;
export type ElementId = (typeof ELEMENT_IDS)[number];

export interface ElementDef {
  name: string;
  family: "core" | "expanded" | "special";
  weight: number; 
}

export const ELEMENTS: Record<ElementId, ElementDef> = {
  wood: { name: "Wood", family: "core", weight: 16 },
  fire: { name: "Fire", family: "core", weight: 16 },
  earth: { name: "Earth", family: "core", weight: 16 },
  metal: { name: "Metal", family: "core", weight: 16 },
  water: { name: "Water", family: "core", weight: 16 },
  thunder: { name: "Thunder", family: "expanded", weight: 4 },
  ice: { name: "Ice", family: "expanded", weight: 4 },
  wind: { name: "Wind", family: "expanded", weight: 4 },
  yin: { name: "Yin / Darkness", family: "special", weight: 4 },
  yang: { name: "Yang / Light", family: "special", weight: 4 },
};

// ---- Spiritual Root grades ----
export const ROOT_GRADE_IDS = [
  "mortal", "ordinary", "superior", "earth", "heaven", "immortal",
] as const;
export type RootGradeId = (typeof ROOT_GRADE_IDS)[number];

export interface RootGradeDef {
  id: RootGradeId;
  name: string;
  weight: number;
  cultivationMultiplier: number;
  startingMastery: number;
  minElements: number;
  maxElements: number;
}

export const ROOT_GRADES: readonly RootGradeDef[] = [
  { id: "mortal", name: "Mortal", weight: 35, cultivationMultiplier: 0.8, startingMastery: 5, minElements: 1, maxElements: 1 },
  { id: "ordinary", name: "Ordinary", weight: 30, cultivationMultiplier: 1.0, startingMastery: 10, minElements: 1, maxElements: 1 },
  { id: "superior", name: "Superior", weight: 20, cultivationMultiplier: 1.15, startingMastery: 20, minElements: 1, maxElements: 2 },
  { id: "earth", name: "Earth-grade", weight: 10, cultivationMultiplier: 1.35, startingMastery: 30, minElements: 2, maxElements: 3 },
  { id: "heaven", name: "Heaven-grade", weight: 4, cultivationMultiplier: 1.6, startingMastery: 40, minElements: 3, maxElements: 5 },
  { id: "immortal", name: "Immortal", weight: 1, cultivationMultiplier: 1.9, startingMastery: 50, minElements: 10, maxElements: 10 },
];

export function rootGrade(id: RootGradeId): RootGradeDef {
  const grade = ROOT_GRADES.find((g) => g.id === id);
  if (!grade) throw new Error(`Unknown root grade: ${id}`);
  return grade;
}

// ---- Root Bone ----
export const WEAPON_IDS = [
  "fist", "sword", "saber", "staff", "spear", "dagger", "fan", "brush", "zither",
] as const;
export type WeaponId = (typeof WEAPON_IDS)[number];

export const WEAPON_NAMES: Record<WeaponId, string> = {
  fist: "Fist", sword: "Sword", saber: "Saber", staff: "Staff", spear: "Spear",
  dagger: "Dagger", fan: "Fan", brush: "Brush", zither: "Zither",
};

export const ROOT_BONE_TIER_IDS = [
  "ordinary", "clear", "profound", "heavenly", "unique",
] as const;
export type RootBoneTierId = (typeof ROOT_BONE_TIER_IDS)[number];

export interface RootBoneTierDef {
  id: RootBoneTierId;
  name: string;
  weight: number;
  learningEfficiency: number;
  powerBonus: number; // 0.12 = +12% External Technique power
}

export const ROOT_BONE_TIERS: readonly RootBoneTierDef[] = [
  { id: "ordinary", name: "Ordinary", weight: 70, learningEfficiency: 1.0, powerBonus: 0 },
  { id: "clear", name: "Clear", weight: 20, learningEfficiency: 1.15, powerBonus: 0.05 },
  { id: "profound", name: "Profound", weight: 8, learningEfficiency: 1.35, powerBonus: 0.12 },
  { id: "heavenly", name: "Heavenly", weight: 1.8, learningEfficiency: 1.65, powerBonus: 0.22 },
  { id: "unique", name: "Unique", weight: 0.2, learningEfficiency: 2.0, powerBonus: 0.35 },
];

export function rootBoneTier(id: RootBoneTierId): RootBoneTierDef {
  const tier = ROOT_BONE_TIERS.find((t) => t.id === id);
  if (!tier) throw new Error(`Unknown root bone tier: ${id}`);
  return tier;
}

// ---- Elemental mastery ranks ----
const MASTERY_RANKS = [
  { min: 100, name: "Perfected" },
  { min: 80, name: "Grandmaster" },
  { min: 60, name: "Profound" },
  { min: 40, name: "Adept" },
  { min: 20, name: "Initiate" },
  { min: 0, name: "Unfamiliar" },
];

export function masteryRank(mastery: number): string {
  return (MASTERY_RANKS.find((r) => mastery >= r.min) ?? MASTERY_RANKS[5]).name;
}