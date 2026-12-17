import { CONFIG } from "./config";
import {
  externalTechniqueDef,
  type ExternalTechniqueDef,
} from "./definitions/externalTechniques";
import { ELEMENTS, rootBoneTier } from "./definitions/innate";
import { REALMS } from "./definitions/realms";
import type { ExternalTechniqueState, GameState, PlayerState } from "./types";
import { itemCount, spendItems } from "./inventory";
import { boneMultiplier, comprehensionLearning } from "./physique";


export function emptyExternalState(): ExternalTechniqueState {
  return { learned: [], equipped: [], learningId: null, progress: {} };
}

export function isAligned(player: PlayerState, def: ExternalTechniqueDef): boolean {
  return player.rootBone.weapon === def.weapon;
}

export function externalTier(def: ExternalTechniqueDef): number {
  return REALMS.findIndex((r) => r.id === def.minRealmId);
}

export const upgradesOf = (player: PlayerState, id: string): number => player.external.tiers?.[id] ?? 0;
export const usesOf = (player: PlayerState, id: string): number => player.external.uses?.[id] ?? 0;

export const artTier = (player: PlayerState, def: ExternalTechniqueDef): number =>
  externalTier(def) + upgradesOf(player, def.id);

export const artQiCost = (player: PlayerState, def: ExternalTechniqueDef): number =>
  def.qiCost * CONFIG.artUpgradeCostFactor ** upgradesOf(player, def.id);

export function artName(player: PlayerState, def: ExternalTechniqueDef): string {
  const n = upgradesOf(player, def.id);
  return n > 0 ? `${def.name} +${n}` : def.name;
}

export function externalLearnSpeed(player: PlayerState, def: ExternalTechniqueDef): number {
  const bone = isAligned(player, def)
    ? rootBoneTier(player.rootBone.tierId).learningEfficiency * boneMultiplier(player)
    : 1;
  return bone * comprehensionLearning(player);
}

export function externalPowerContribution(
  player: PlayerState,
  def: ExternalTechniqueDef,
): number {
  const alignment = isAligned(player, def)
    ? 1 + rootBoneTier(player.rootBone.tierId).powerBonus * boneMultiplier(player)
    : 1;

  let synergy = 1;
  if (def.element) {
    const above = Math.max(0, player.elementalMastery[def.element] - CONFIG.masterySynergyThreshold);
    synergy += Math.min(CONFIG.masterySynergyCap, above * CONFIG.masterySynergyPerPoint);
  }
  return def.basePower * CONFIG.artUpgradePowerGrowth ** upgradesOf(player, def.id) * alignment * synergy;
}

export function externalLearnBlockedReason(
  state: GameState,
  def: ExternalTechniqueDef,
): string | null {
  const { external, realmIndex, elementalMastery } = state.player;
  if (external.learned.includes(def.id)) return "Already learned";

  if (def.inheritanceOnly) return "Found only in an Inheritance Realm";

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

export interface ArtUpgradeNeeds {
  targetTier: number;
  stones: number;
  seconds: number;
  masteryNeeded: number;
  usesNeeded: number;
}

export function artUpgradeNeeds(player: PlayerState, def: ExternalTechniqueDef): ArtUpgradeNeeds {
  const n = upgradesOf(player, def.id);
  const targetTier = artTier(player, def) + 1;
  return {
    targetTier,
    stones: Math.round(CONFIG.artUpgradeStones * CONFIG.raidRewardRealmMultiplier ** targetTier),
    seconds: def.learnSeconds * CONFIG.artUpgradeTimeFactor * (n + 1),
    masteryNeeded: def.element ? CONFIG.artUpgradeMasteryPerTier * targetTier : 0,
    usesNeeded: CONFIG.artUpgradeUses * (n + 1),
  };
}

export function artUpgradeBlockedReason(state: GameState, def: ExternalTechniqueDef): string | null {
  const { external, realmIndex, elementalMastery } = state.player;
  if (!external.learned.includes(def.id)) return "Learn it first";
  if (external.upgradingId) {
    return external.upgradingId === def.id ? "Being refined" : "Another art is being refined";
  }
  const need = artUpgradeNeeds(state.player, def);
  if (need.targetTier >= REALMS.length) return "Fully refined";
  if (realmIndex < need.targetTier) return `Requires ${REALMS[need.targetTier].name}`;
  if (def.element && elementalMastery[def.element] < need.masteryNeeded) {
    const have = Math.floor(elementalMastery[def.element]);
    return `Requires ${ELEMENTS[def.element].name} mastery ${need.masteryNeeded} (you have ${have})`;
  }
  const uses = usesOf(state.player, def.id);
  if (uses < need.usesNeeded) return `Use it in battle ${need.usesNeeded} times (${uses} so far)`;
  if (itemCount(state, "spirit_stone") < need.stones) return `Needs ${need.stones} spirit stones`;
  return null;
}

export function startUpgradeExternal(state: GameState, id: string): GameState | null {
  const def = externalTechniqueDef(id);
  if (artUpgradeBlockedReason(state, def) !== null) return null;
  const paid = spendItems(state, [{ id: "spirit_stone", amount: artUpgradeNeeds(state.player, def).stones }]);
  if (!paid) return null;
  return { ...paid, player: { ...paid.player, external: { ...paid.player.external, upgradingId: id } } };
}

function advanceLearning(player: PlayerState, external: ExternalTechniqueState, elapsedSec: number): ExternalTechniqueState {
  const id = external.learningId;
  if (!id) return external;

  const def = externalTechniqueDef(id);
  const progress = (external.progress[id] ?? 0) + elapsedSec * externalLearnSpeed(player, def);

  if (progress >= def.learnSeconds) {
    const progressLeft = { ...external.progress };
    delete progressLeft[id];
    const hasSlot = external.equipped.length < CONFIG.externalTechniqueSlots;
    return {
      ...external,
      learned: [...external.learned, id],
      equipped: hasSlot ? [...external.equipped, id] : external.equipped,
      learningId: null,
      progress: progressLeft,
    };
  }
  return { ...external, progress: { ...external.progress, [id]: progress } };
}

function advanceUpgrade(player: PlayerState, external: ExternalTechniqueState, elapsedSec: number): ExternalTechniqueState {
  const id = external.upgradingId;
  if (!id) return external;

  const def = externalTechniqueDef(id);
  const total = artUpgradeNeeds(player, def).seconds;
  const done = (external.upgradeProgress?.[id] ?? 0) + elapsedSec * externalLearnSpeed(player, def);

  if (done >= total) {
    const left = { ...external.upgradeProgress };
    delete left[id];
    return {
      ...external,
      tiers: { ...external.tiers, [id]: upgradesOf(player, id) + 1 },
      upgradingId: null,
      upgradeProgress: left,
    };
  }
  return { ...external, upgradeProgress: { ...external.upgradeProgress, [id]: done } };
}

export function advanceExternalTechniques(player: PlayerState, elapsedSec: number): ExternalTechniqueState {
  const learning = advanceLearning(player, player.external, elapsedSec);
  return advanceUpgrade(player, learning, elapsedSec);
}