import { describe, expect, it } from "vitest";
import { breakthrough, foundationPreview } from "./breakthrough";
import { cultivationRate, simulate } from "./simulate";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";

const sec = (s: number) => s * 1000;
const start = () => createInitialState(0, TEST_CHARACTER);

describe("breakthrough", () => {
    it("is refused when not at the threshold", () => {
        const { state } = simulate(start(), sec(50));
        expect(breakthrough(state, sec(50))).toBeNull();
    });

    it("is refused in the last defined realm", () => {
        const s = start();
        const maxed = { ...s, player: { ...s.player, realmIndex: 4, stageIndex: 3, qi: 1e9 } };
        expect(breakthrough(maxed, 0)).toBeNull();
    });

    it("scores the tempering pool and enters the next realm", () => {
        // 2400 Qi: 1500 pays layers 1-8, 900 left; layer 9 costs 300 -> excess 600
        const { state } = simulate(start(), sec(2400));
        expect(foundationPreview(state).score).toBe(63);

        const next = breakthrough(state, sec(2400));
        expect(next).not.toBeNull();
        expect(next!.player.realmIndex).toBe(1);
        expect(next!.player.stageIndex).toBe(0);
        expect(next!.player.qi).toBe(0);
        expect(next!.player.breakthroughs).toHaveLength(1);
        expect(next!.player.breakthroughs[0].rewardMultiplier).toBe(1.45);
    });

    it("raises the Qi rate: x3 for the realm, +11.25% for the foundation", () => {
        const { state } = simulate(start(), sec(2400));
        const next = breakthrough(state, sec(2400))!;
        expect(cultivationRate(next)).toBeCloseTo(3 * 1.1125);
    });

    it("resets waiting time but keeps the Spirit loss", () => {
        const { state } = simulate(start(), sec(2400)); // waited 600s at the threshold
        const next = breakthrough(state, sec(2400))!;
        expect(next.player.temperingSeconds).toBe(0);
        expect(next.player.spirit).toBeCloseTo(100 - 600 / 1800);
    });
});