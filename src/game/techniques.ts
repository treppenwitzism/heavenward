import { CONFIG } from "./config";
import { ELEMENTS } from "./definitions/innate";
import { REALMS } from "./definitions/realms";
import { techniqueDef, type InternalTechniqueDef } from "./definitions/techniques";
import type { GameState, PlayerState, SpiritualRoot, TechniqueState } from "./types";

export function emptyTechniqueState(): TechniqueState {
  return { learned: [], equipped: null, learningId: null, progress: {} };
}

export function learnSpeed(root: SpiritualRoot, def: InternalTechniqueDef): number {
  if (def.element === null || root.elements.includes(def.element)) return 1;
  return CONFIG.nonInnateLearnFactor;
}

export function techniqueRateMultiplier(techniques: TechniqueState): number {
  if (!techniques.equipped) return 1;
  return 1 + techniqueDef(techniques.equipped).qiBonus;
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
    const progress = (techniques.progress[id] ?? 0) + elapsedSec * learnSpeed(player.root, def);
    if (progress >= def.learnSeconds) {
      const progressLeft = { ...techniques.progress };
      delete progressLeft[id];
      techniques = {
        learned: [...techniques.learned, id],
        equipped: techniques.equipped ?? id, 
        learningId: null,
        progress: progressLeft,
      };
    } else {
      techniques = { ...techniques, progress: { ...techniques.progress, [id]: progress } };
    }
  }

  return { techniques, elementalMastery };
}