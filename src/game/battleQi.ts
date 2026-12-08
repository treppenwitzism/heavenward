import { CONFIG } from "./config";
import { REALMS, stageCost, type RealmDef } from "./definitions/realms";
import { cultivationRate } from "./simulate";
import type { GameState } from "./types";

const realmTotal = (realm: RealmDef): number =>
  realm.stages.reduce((sum, _, i) => sum + stageCost(realm, i), 0);

export function accumulatedQi(state: GameState): number {
  const { realmIndex, stageIndex, qi } = state.player;
  let total = qi;
  for (let r = 0; r < realmIndex; r++) total += realmTotal(REALMS[r]);
  const realm = REALMS[realmIndex];
  for (let i = 0; i < stageIndex; i++) total += stageCost(realm, i);
  return total;
}

export function battleQiPool(state: GameState): number {
  if (state.player.realmIndex < CONFIG.battleFormulaRealm) return CONFIG.battleFixedQi;
  return Math.max(CONFIG.battleFixedQi, Math.floor(CONFIG.battleQiFraction * accumulatedQi(state)));
}

export const artQiCost = (pool: number): number =>
  Math.max(1, Math.round(pool * CONFIG.battleArtCostFraction));

export function battleQiRegen(state: GameState, pool: number): number {
  const baseline = CONFIG.qiBaseRate * CONFIG.realmRateMultiplier ** state.player.realmIndex;
  return Math.max(1, Math.round((CONFIG.battleQiRegenFraction * pool * cultivationRate(state)) / baseline));
}