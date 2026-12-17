import { CONFIG } from "./config";
import { ELEMENTS } from "./definitions/innate";
import { SPIRIT_HERB, SPIRIT_STONE, essenceId, itemDef } from "./definitions/items";
import { REALMS } from "./definitions/realms";
import { techniqueDef, type InternalTechniqueDef } from "./definitions/techniques";
import { itemCount, spendItems } from "./inventory";
import type { GameState, PlayerState, SpiritualRoot, TechniqueState } from "./types";
import { comprehensionLearning } from "./physique";

export function emptyTechniqueState(): TechniqueState {
  return { learned: [], equipped: null, learningId: null, progress: {}, ranks: {} };
}

export function learnSpeed(root: SpiritualRoot, def: InternalTechniqueDef): number {
  if (def.element === null || root.elements.includes(def.element)) return 1;
  return CONFIG.nonInnateLearnFactor;
}

export function techniqueLearnSpeed(player: PlayerState, def: InternalTechniqueDef): number {
  return learnSpeed(player.root, def) * comprehensionLearning(player);
}

export function techniqueRank(techniques: TechniqueState, id: string): number {
  return techniques.ranks[id] ?? 1;
}

export function techniqueQiBonus(def: InternalTechniqueDef, rank: number): number {
  return def.qiBonus * (1 + CONFIG.techniqueRankBonusFactor * (rank - 1));
}

export function techniqueRateMultiplier(techniques: TechniqueState): number {
  if (!techniques.equipped) return 1;
  const def = techniqueDef(techniques.equipped);
  return 1 + techniqueQiBonus(def, techniqueRank(techniques, def.id));
}

export function learnBlockedReason(
  state: GameState,
  def: InternalTechniqueDef,
): string | null {
  const { techniques, realmIndex, elementalMastery } = state.player;
  if (techniques.learned.includes(def.id)) return "Already learned";

  const requiredRealm = REALMS.findIndex((r) => r.id === def.minRealmId);
  if (realmIndex < requiredRealm) return `Requires ${REALMS[requiredRealm].name}`;

  if (def.element && elementalMastery[def.element] < def.minMastery) {
    const have = Math.floor(elementalMastery[def.element]);
    return `Requires ${ELEMENTS[def.element].name} mastery ${def.minMastery} (you have ${have})`;
  }
  return null;
}

export function startLearning(state: GameState, id: string): GameState | null {
  if (learnBlockedReason(state, techniqueDef(id)) !== null) return null;
  return {
    ...state,
    player: {
      ...state.player,
      techniques: { ...state.player.techniques, learningId: id },
    },
  };
}

export function equipTechnique(state: GameState, id: string | null): GameState | null {
  if (id !== null && !state.player.techniques.learned.includes(id)) return null;
  return {
    ...state,
    player: {
      ...state.player,
      techniques: { ...state.player.techniques, equipped: id },
    },
  };
}

export interface UpgradeCost {
  stones: number;
  materialId: string;
  materialCount: number;
}

export function upgradeCost(def: InternalTechniqueDef, rank: number): UpgradeCost | null {
  if (rank >= CONFIG.techniqueMaxRank) return null;
  return {
    stones: def.upgradeStones * 2 ** (rank - 1),
    materialId: def.element ? essenceId(def.element) : SPIRIT_HERB,
    materialCount: rank,
  };
}

export function upgradeBlockedReason(
  state: GameState,
  def: InternalTechniqueDef,
): string | null {
  const { techniques } = state.player;
  if (!techniques.learned.includes(def.id)) return "Not learned";
  const cost = upgradeCost(def, techniqueRank(techniques, def.id));
  if (!cost) return "Maximum rank";

  const stones = itemCount(state, SPIRIT_STONE);
  if (stones < cost.stones) {
    return `Needs ${cost.stones} Spirit Stones (you have ${stones})`;
  }
  const have = itemCount(state, cost.materialId);
  if (have < cost.materialCount) {
    return `Needs ${cost.materialCount} ${itemDef(cost.materialId).name} (you have ${have})`;
  }
  return null;
}

export function upgradeTechnique(state: GameState, id: string): GameState | null {
  const def = techniqueDef(id);
  if (!state.player.techniques.learned.includes(id)) return null;

  const rank = techniqueRank(state.player.techniques, id);
  const cost = upgradeCost(def, rank);
  if (!cost) return null;

  const paid = spendItems(state, [
    { id: SPIRIT_STONE, amount: cost.stones },
    { id: cost.materialId, amount: cost.materialCount },
  ]);
  if (!paid) return null;

  return {
    ...paid,
    player: {
      ...paid.player,
      techniques: {
        ...paid.player.techniques,
        ranks: { ...paid.player.techniques.ranks, [id]: rank + 1 },
      },
    },
  };
}

export function advanceTechniques(
  player: PlayerState,
  elapsedSec: number,
): Pick<PlayerState, "techniques" | "elementalMastery"> {
  let { techniques, elementalMastery } = player;

  const equipped = techniques.equipped ? techniqueDef(techniques.equipped) : null;
  if (equipped?.element && equipped.masteryPerHour > 0) {
    const grown = Math.min(
      CONFIG.masteryMax,
      elementalMastery[equipped.element] + (equipped.masteryPerHour * elapsedSec) / 3600,
    );
    elementalMastery = { ...elementalMastery, [equipped.element]: grown };
  }

  const id = techniques.learningId;
  if (id) {
    const def = techniqueDef(id);
    const progress = (techniques.progress[id] ?? 0) + elapsedSec * techniqueLearnSpeed(player, def);
    if (progress >= def.learnSeconds) {
      const progressLeft = { ...techniques.progress };
      delete progressLeft[id];
      techniques = {
        ...techniques,
        learned: [...techniques.learned, id],
        equipped: techniques.equipped ?? id, // auto-equip the first technique
        learningId: null,
        progress: progressLeft,
      };
    } else {
      techniques = { ...techniques, progress: { ...techniques.progress, [id]: progress } };
    }
  }

  return { techniques, elementalMastery };
}