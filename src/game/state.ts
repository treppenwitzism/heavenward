import { CONFIG } from "./config";
import type { GameState } from "./types";

export const SAVE_VERSION = 3;

export function createInitialState(now: number): GameState {
    return {
        player: {
            realmIndex: 0,
            stageIndex: 0,
            qi: 0,
            lifetimeQi: 0,
            breakthroughs: [],
            spirit: CONFIG.spiritMax,
            temperingSeconds: 0,
        },
        meta: { saveVersion: SAVE_VERSION, lastSimulatedAt: now },
    };
}