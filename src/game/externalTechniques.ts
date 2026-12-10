import { CONFIG } from "./config";
import {
  externalTechniqueDef,
  type ExternalTechniqueDef,
} from "./definitions/externalTechniques";
import { ELEMENTS, rootBoneTier } from "./definitions/innate";
import { REALMS } from "./definitions/realms";
import type { ExternalTechniqueState, GameState, PlayerState } from "./types";


export function emptyExternalState(): ExternalTechniqueState {
  return { learned: [], equipped: [], learningId: null, progress: {} };
}

export function isAligned(player: PlayerState, def: ExternalTechniqueDef): boolean {
  return player.rootBone.weapon === def.weapon;
}

export function externalTier(def: ExternalTechniqueDef): number {
  return REALMS.findIndex((r) => r.id === def.minRealmId);
}

export function externalLearnSpeed(player: PlayerState, def: ExternalTechniqueDef): number {
  return isAligned(player, def) ? rootBoneTier(player.rootBone.tierId).learningEfficiency : 1;
}

export function externalPowerContribution(
  player: PlayerState,
  def: ExternalTechniqueDef,
): number {
  const alignment = isAligned(player, def)
    ? 1 + rootBoneTier(player.rootBone.tierId).powerBonus
    : 1;

  let synergy = 1;
  if (def.element) {
    const above = Math.max(0, player.elementalMastery[def.element] - CONFIG.masterySynergyThreshold);
    synergy += Math.min(CONFIG.masterySynergyCap, above * CONFIG.masterySynergyPerPoint);
  }
  return def.basePower * alignment * synergy;
}

export function externalLearnBlockedReason(
  state: GameState,
  def: ExternalTechniqueDef,
): string | null {
  const { external, realmIndex, elementalMastery } = state.player;
  if (external.learned.includes(def.id)) return "Already learned";

  const requiredRealm = REALMS.findIndex((r) => r.id === def.minRealmId);
  if (realmIndex < requiredRealm) return `Requires ${REALMS[requiredRealm].name}`;

  if (def.element && elementalMastery[def.element] < def.minMastery) {
    const have = Math.floor(elementalMastery[def.element]);
    return `Requires ${ELEMENTS[def.element].name} mastery ${def.minMastery} (you have ${have})`;
  }
  return null;
}

export function startLearningExternal(state: GameState, id: string): GameState | null {
  if (externalLearnBlockedReason(state, externalTechniqueDef(id)) !== null) return null;
  return {
    ...state,
    player: {
      ...state.player,
      external: { ...state.player.external, learningId: id },
    },
  };
}

export function equipExternal(state: GameState, id: string): GameState | null {
  const { external } = state.player;
  if (!external.learned.includes(id) || external.equipped.includes(id)) return null;
  if (external.equipped.length >= CONFIG.externalTechniqueSlots) return null;
  return {
    ...state,
    player: {
      ...state.player,
      external: { ...external, equipped: [...external.equipped, id] },
    },
  };
}

export function unequipExternal(state: GameState, id: string): GameState | null {
  const { external } = state.player;
  if (!external.equipped.includes(id)) return null;
  return {
    ...state,
    player: {
      ...state.player,
      external: { ...external, equipped: external.equipped.filter((e) => e !== id) },
    },
  };
}

export function advanceExternalTechniques(
  player: PlayerState,
  elapsedSec: number,
): ExternalTechniqueState {
  const external = player.external;
  const id = external.learningId;
  if (!id) return external;

  const def = externalTechniqueDef(id);
  const progress = (external.progress[id] ?? 0) + elapsedSec * externalLearnSpeed(player, def);

  if (progress >= def.learnSeconds) {
    const progressLeft = { ...external.progress };
    delete progressLeft[id];
    const hasSlot = external.equipped.length < CONFIG.externalTechniqueSlots;
    return {
      learned: [...external.learned, id],
      equipped: hasSlot ? [...external.equipped, id] : external.equipped,
      learningId: null,
      progress: progressLeft,
    };
  }
  return { ...external, progress: { ...external.progress, [id]: progress } };
}