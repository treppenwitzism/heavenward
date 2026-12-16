import { CONFIG } from "./config";
import { physiqueDef, type PhysiqueDef } from "./definitions/physique";
import type { PhysiqueState, PlayerState } from "./types";

export const DEFAULT_PHYSIQUE: PhysiqueState = { id: "mortal_frame", comprehension: 25 };

export function physiqueOf(player: PlayerState): { def: PhysiqueDef; comprehension: number } {
  const state = player.physique ?? DEFAULT_PHYSIQUE;
  return { def: physiqueDef(state.id), comprehension: state.comprehension };
}

export function comprehensionOf(player: PlayerState): number {
  return physiqueOf(player).comprehension;
}

export function rootMultiplier(player: PlayerState): number {
  return physiqueOf(player).def.rootMultiplier;
}

export function boneMultiplier(player: PlayerState): number {
  return physiqueOf(player).def.boneMultiplier;
}

export function comprehensionLearning(player: PlayerState): number {
  const value = comprehensionOf(player);
  return Math.max(0.9, 1 + (CONFIG.comprehensionLearning * (value - 25)) / 75);
}