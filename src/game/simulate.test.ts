import { describe, expect, it } from "vitest";
import { createInitialState } from "./state";
import { excessQi, isBreakthroughReady, simulate } from "./simulate";
import { TEST_CHARACTER } from "./testing";

const sec = (s: number) => s * 1000;
const start = () => createInitialState(0, TEST_CHARACTER);
describe("simulate", () => {
    it("accumulates Qi within a stage", () => {
        const { state } = simulate(start(), sec(50));
        expect(state.player.qi).toBe(50);
        expect(state.player.stageIndex).toBe(0);
    });

    it("advances a stage when full", () => {
        const { state } = simulate(start(), sec(100));
        expect(state.player.stageIndex).toBe(1);
        expect(state.player.qi).toBe(0);
    });

    it("carries leftover Qi across several stages", () => {
        // 250 Qi: pays 100 (layer 1) and 125 (layer 2), leaves 25
        const { state } = simulate(start(), sec(250));
        expect(state.player.stageIndex).toBe(2);
        expect(state.player.qi).toBe(25);
    });

    it("stops at the last stage and builds the tempering pool", () => {
        // 1900 Qi: 1500 pays layers 1-8, leaving 400 at layer 9 (cost 300)
        const { state } = simulate(start(), sec(1900));
        expect(state.player.stageIndex).toBe(8);
        expect(state.player.qi).toBe(400);
        expect(isBreakthroughReady(state)).toBe(true);
        expect(excessQi(state)).toBe(100);
    });

    it("ignores a clock set backwards", () => {
        const s = createInitialState(sec(1000), TEST_CHARACTER);
        const { state, qiGained } = simulate(s, sec(500));
        expect(qiGained).toBe(0);
        expect(state.player.qi).toBe(0);
    });

    it("caps offline time at 8 hours", () => {
        const { state, qiGained } = simulate(start(), sec(100 * 3600));
        expect(qiGained).toBe(8 * 3600);
        expect(state.player.lifetimeQi).toBe(8 * 3600);
    });

    it("does not drain Spirit before the threshold", () => {
        const { state } = simulate(start(), sec(1000));
        expect(state.player.spirit).toBe(100);
        expect(state.player.temperingSeconds).toBe(0);
    });

    it("drains Spirit while waiting at the threshold", () => {
        // 3600 Qi: layers 1-9 cost 1800, so the last 1800 seconds were spent waiting
        const { state } = simulate(start(), sec(3600));
        expect(state.player.temperingSeconds).toBeCloseTo(1800);
        expect(state.player.spirit).toBeCloseTo(99);
    });
});