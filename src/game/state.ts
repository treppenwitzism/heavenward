import type { GameState } from "./types";

export const SAVE_VERSION = 1;

export function createInitialState(now: number): GameState {
  return {
    player: { realmIndex: 0, stageIndex: 0, qi: 0, lifetimeQi: 0 },
    meta: { saveVersion: SAVE_VERSION, lastSimulatedAt: now },
  };
}