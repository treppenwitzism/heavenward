import { CONFIG } from "../config";

export interface RealmDef {
  id: string;
  name: string;
  stages: string[];   // subdivision names, in order
  baseCost: number;   // Qi cost of the first stage
}

const layers = Array.from({ length: 9 }, (_, i) => `Layer ${i + 1}`);
const fourStages = ["Early", "Middle", "Late", "Peak"];

// Base cost grows x8 per major realm: 100, 800, 6400, ...
const base = (realmIndex: number) =>
  100 * CONFIG.realmCostMultiplier ** realmIndex;

export const REALMS: RealmDef[] = [
  { id: "qi_refining", name: "Qi Refining", stages: layers, baseCost: base(0) },
  { id: "foundation", name: "Foundation Establishment", stages: fourStages, baseCost: base(1) },
  { id: "core_formation", name: "Core Formation", stages: fourStages, baseCost: base(2) },
  { id: "nascent_soul", name: "Nascent Soul", stages: fourStages, baseCost: base(3) },
  { id: "soul_formation", name: "Soul Formation", stages: fourStages, baseCost: base(4) },
];

/** Qi needed to fill a stage. stageIndex is 0-based. */
export function stageCost(realm: RealmDef, stageIndex: number): number {
  return realm.baseCost * (1 + CONFIG.stageCostStep * stageIndex);
}