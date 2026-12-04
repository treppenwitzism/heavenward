import { describe, expect, it } from "vitest";
import { addInjury, currentInjury, effectPowerMultiplier, effectQiMultiplier } from "./effects";
import { powerLevel } from "./power";
import { cultivationRate, simulate } from "./simulate";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";

const sec = (s: number) => s * 1000;
const start = () => createInitialState(0, TEST_CHARACTER);

describe("addInjury", () => {
  it("adds an injury with its full duration", () => {
    const s = addInjury(start(), "minor");
    expect(s.player.effects).toEqual([{ id: "injury_minor", remainingSeconds: 600 }]);
  });

  it("lets a worse injury replace a milder one", () => {
    const s = addInjury(addInjury(start(), "minor"), "moderate");
    expect(s.player.effects).toEqual([{ id: "injury_moderate", remainingSeconds: 1800 }]);
  });

  it("never lets a milder injury replace a worse one", () => {
    const s = addInjury(addInjury(start(), "severe"), "minor");
    expect(currentInjury(s.player.effects)?.id).toBe("injury_severe");
  });
});

describe("injury modifiers", () => {
  it("multiply Qi rate and Power", () => {
    const s = addInjury(start(), "moderate");
    expect(effectQiMultiplier(s.player.effects)).toBe(0.75);
    expect(effectPowerMultiplier(s.player.effects)).toBe(0.75);
    expect(cultivationRate(s)).toBeCloseTo(0.75);
    expect(powerLevel(s).total).toBeCloseTo(75);
  });
});

describe("simulate with effects", () => {
  const injured = (seconds: number) => {
    const s = start();
    return { ...s, player: { ...s.player, effects: [{ id: "injury_moderate", remainingSeconds: seconds }] } };
  };

  it("splits the interval exactly where the injury ends", () => {
    const { state, qiGained } = simulate(injured(100), sec(200));
    expect(qiGained).toBeCloseTo(100 * 0.75 + 100 * 1); // 175
    expect(state.player.effects).toEqual([]);
  });

  it("counts a longer injury down", () => {
    const { state, qiGained } = simulate(injured(500), sec(200));
    expect(qiGained).toBeCloseTo(150);
    expect(state.player.effects).toEqual([{ id: "injury_moderate", remainingSeconds: 300 }]);
  });
});