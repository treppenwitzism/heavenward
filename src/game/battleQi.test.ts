import { describe, expect, it } from "vitest";
import { accumulatedQi, artQiCost, battleQiPool, battleQiRegen } from "./battleQi";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";
import type { GameState } from "./types";

const at = (realmIndex: number, stageIndex = 0, qi = 0): GameState => {
  const s = createInitialState(0, TEST_CHARACTER);
  return { ...s, player: { ...s.player, realmIndex, stageIndex, qi } };
};

describe("battle Qi", () => {
  it("adds up the milestones passed plus the Qi in the bar", () => {
    expect(accumulatedQi(at(2))).toBe(6200);
    expect(accumulatedQi(at(2, 0, 300))).toBe(6500);
    expect(accumulatedQi(at(3))).toBe(41400);
  });

  it("is fixed at 100 before Core Formation, however much Qi you hold", () => {
    expect(battleQiPool(at(0))).toBe(100);
    expect(battleQiPool(at(1, 0, 1e6))).toBe(100);
  });

  it("never drops below 100 at Core Formation, then grows with the realm", () => {
    expect(battleQiPool(at(2))).toBe(100);
    expect(battleQiPool(at(3))).toBe(662);
    expect(battleQiPool(at(4))).toBeGreaterThan(battleQiPool(at(3)) * 5);
  });

  it("costs a share of the pool and regenerates at least 1 per turn", () => {
    expect(artQiCost(100)).toBe(25);
    expect(battleQiRegen(at(0), 100)).toBeGreaterThanOrEqual(1);
  });
});