import { CONFIG } from "./config";
import { rootGrade } from "./definitions/innate";
import { REALMS, stageCost } from "./definitions/realms";
import { foundationRateMultiplier } from "./foundation";
import { advanceSpirit, spiritRateMultiplier } from "./spirit";
import { advanceTechniques, techniqueRateMultiplier } from "./techniques";
import type { GameState } from "./types";
import { advanceExternalTechniques } from "./externalTechniques";

export interface SimulationResult {
  state: GameState;
  qiGained: number;
  elapsedMs: number; // after clamping and capping
}

export function cultivationRate(state: GameState): number {
  const { realmIndex, breakthroughs, spirit, root, techniques } = state.player;
  const rootRate = rootGrade(root.gradeId).cultivationMultiplier;
  const techniqueRate = techniqueRateMultiplier(techniques);
  const realmRate = CONFIG.realmRateMultiplier ** realmIndex;
  const foundationRate = foundationRateMultiplier(breakthroughs);
  const spiritRate = spiritRateMultiplier(spirit);
  return CONFIG.qiBaseRate * rootRate * techniqueRate * realmRate * foundationRate * spiritRate;
}

export function simulate(state: GameState, now: number): SimulationResult {
  const rawMs = now - state.meta.lastSimulatedAt;
  const maxMs = CONFIG.offlineCapHours * 3_600_000;
  const elapsedMs = Math.min(Math.max(rawMs, 0), maxMs);
  const elapsedSec = elapsedMs / 1000;

  const rate = cultivationRate(state);
  const qiGained = rate * elapsedSec;

  const { realmIndex } = state.player;
  let { stageIndex, qi, lifetimeQi } = state.player;
  qi += qiGained;
  lifetimeQi += qiGained;

  const realm = REALMS[realmIndex];
  const lastStage = realm.stages.length - 1;
  while (stageIndex < lastStage) {
    const cost = stageCost(realm, stageIndex);
    if (qi < cost) break;
    qi -= cost;
    stageIndex++;
  }

  let temperingSec = 0;
  if (stageIndex === lastStage && realmIndex < REALMS.length - 1) {
    const excess = Math.max(0, qi - stageCost(realm, lastStage));
    temperingSec = Math.min(elapsedSec, excess / rate);
  }

  const spirit = advanceSpirit(
    state.player.spirit,
    state.player.temperingSeconds,
    elapsedSec,
    temperingSec,
  );

  const { techniques, elementalMastery } = advanceTechniques(state.player, elapsedSec);
  const external = advanceExternalTechniques(state.player, elapsedSec);

  return {
    state: {
      player: {
        ...state.player,
        stageIndex,
        qi,
        lifetimeQi,
        spirit,
        temperingSeconds: state.player.temperingSeconds + temperingSec,
        techniques,
        elementalMastery,
        external,
      },
      meta: { ...state.meta, lastSimulatedAt: now },
    },
    qiGained,
    elapsedMs,
  };
}

export function excessQi(state: GameState): number {
  const { realmIndex, stageIndex, qi } = state.player;
  const realm = REALMS[realmIndex];
  if (stageIndex < realm.stages.length - 1) return 0;
  return Math.max(0, qi - stageCost(realm, stageIndex));
}

export function isBreakthroughReady(state: GameState): boolean {
  const { realmIndex, stageIndex, qi } = state.player;
  const realm = REALMS[realmIndex];
  return (
    stageIndex === realm.stages.length - 1 &&
    qi >= stageCost(realm, stageIndex)
  );
}