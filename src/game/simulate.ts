import { CONFIG } from "./config";
import { rootGrade } from "./definitions/innate";
import { REALMS, stageCost } from "./definitions/realms";
import { effectQiMultiplier, effectTickRate } from "./effects";
import { advanceExternalTechniques } from "./externalTechniques";
import { foundationRateMultiplier } from "./foundation";
import { advanceSpirit, spiritRateMultiplier } from "./spirit";
import { advanceTechniques, techniqueRateMultiplier } from "./techniques";
import type { GameState } from "./types";
import { inheritanceOf } from "./inheritance";
import { advanceTravel } from "./travel";
import { sectAbodeBonus } from "./sects";
import { rootMultiplier } from "./physique";

export interface SimulationResult {
  state: GameState;
  qiGained: number;
  elapsedMs: number; // after clamping and capping
}

export function cultivationRate(state: GameState): number {
  const { realmIndex, breakthroughs, spirit, root, techniques, effects } = state.player;
  const rootRate = rootGrade(root.gradeId).cultivationMultiplier * rootMultiplier(state.player);
  const techniqueRate = techniqueRateMultiplier(techniques);
  const realmRate = CONFIG.realmRateMultiplier ** realmIndex;
  const foundationRate = foundationRateMultiplier(breakthroughs);
  const spiritRate = spiritRateMultiplier(spirit);
  const effectRate = effectQiMultiplier(effects);
  const legacyRate = 1 + inheritanceOf(state.player).bonuses.qiRate;
  const abodeRate = 1 + sectAbodeBonus(state);
  return (
    CONFIG.qiBaseRate *
    rootRate *
    techniqueRate *
    realmRate *
    foundationRate *
    spiritRate *
    legacyRate *
    abodeRate *
    effectRate
  );
}

function step(state: GameState, dtSec: number): { state: GameState; qiGained: number } {
  const rate = cultivationRate(state);
  const qiGained = rate * dtSec;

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
    temperingSec = Math.min(dtSec, excess / rate);
  }

  const spirit = advanceSpirit(
    state.player.spirit,
    state.player.temperingSeconds,
    dtSec,
    temperingSec,
  );
  const { techniques, elementalMastery } = advanceTechniques(state.player, dtSec);
  const external = advanceExternalTechniques(state.player, dtSec);

  const effects = state.player.effects
    .map((e) => ({
      ...e,
      remainingSeconds: e.remainingSeconds - dtSec * effectTickRate(state, e),
    }))
    .filter((e) => e.remainingSeconds > 0);

  return {
    state: {
      ...state,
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
        effects,
      },
    },
    qiGained,
  };
}

export function simulate(state: GameState, now: number): SimulationResult {
  const rawMs = now - state.meta.lastSimulatedAt;
  const maxMs = CONFIG.offlineCapHours * 3_600_000;
  const elapsedMs = Math.min(Math.max(rawMs, 0), maxMs);

  let current = state;
  let remaining = elapsedMs / 1000;
  let qiGained = 0;

  while (remaining > 0) {
    const live = current.player.effects.filter((e) => e.remainingSeconds > 0);
    const dt = Math.min(remaining, ...live.map((e) => e.remainingSeconds / effectTickRate(current, e)));
    const result = step(current, dt);
    current = result.state;
    qiGained += result.qiGained;
    remaining -= dt;
  }

  return {
    state: {
      ...current,
      player: advanceTravel(current.player, now),
      meta: { ...current.meta, lastSimulatedAt: now },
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