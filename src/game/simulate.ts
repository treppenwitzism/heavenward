import { CONFIG } from "./config";
import { REALMS, stageCost } from "./definitions/realms";
import type { GameState } from "./types";
import { foundationRateMultiplier } from "./foundation";

export interface SimulationResult {
    state: GameState;
    qiGained: number;
    elapsedMs: number; // after clamping and capping
}

export function cultivationRate(state: GameState): number {
    const realmRate = CONFIG.realmRateMultiplier ** state.player.realmIndex;
    const foundationRate = foundationRateMultiplier(state.player.breakthroughs);
    return CONFIG.qiBaseRate * realmRate * foundationRate;
}

export function simulate(state: GameState, now: number): SimulationResult {
    // Reject negative time and cap long absences.
    const rawMs = now - state.meta.lastSimulatedAt;
    const maxMs = CONFIG.offlineCapHours * 3_600_000;
    const elapsedMs = Math.min(Math.max(rawMs, 0), maxMs);

    const qiGained = cultivationRate(state) * (elapsedMs / 1000);

    const { realmIndex } = state.player;
    let { stageIndex, qi, lifetimeQi } = state.player;
    qi += qiGained;
    lifetimeQi += qiGained;

    const realm = REALMS[realmIndex];
    while (stageIndex < realm.stages.length - 1) {
        const cost = stageCost(realm, stageIndex);
        if (qi < cost) break;
        qi -= cost;
        stageIndex++;
    }

    return {
        state: {
            player: { ...state.player, stageIndex, qi, lifetimeQi },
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