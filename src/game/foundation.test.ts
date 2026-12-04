import { describe, expect, it } from "vitest";
import { CONFIG } from "./config";
import { foundationQuality, foundationRateMultiplier, foundationScore } from "./foundation";

describe("foundationScore", () => {
  it("is 0 with no excess", () => {
    expect(foundationScore(0, 300)).toBe(0);
  });
  it("is 50 when excess = k * cost * ln 2", () => {
    expect(foundationScore(CONFIG.foundationK * 300 * Math.LN2, 300)).toBe(50);
  });
  it("never exceeds 100", () => {
    expect(foundationScore(1e12, 300)).toBe(100);
  });
});

describe("foundationQuality", () => {
  it("maps scores to the GDD bands", () => {
    expect(foundationQuality(0)).toEqual({ name: "Fragile", rewardMultiplier: 1.0 });
    expect(foundationQuality(39).name).toBe("Stable");
    expect(foundationQuality(40).name).toBe("Solid");
    expect(foundationQuality(63).name).toBe("Profound");
    expect(foundationQuality(100)).toEqual({ name: "Perfect", rewardMultiplier: 2.0 });
  });
});

describe("foundationRateMultiplier", () => {
  it("is 1 with no breakthroughs", () => {
    expect(foundationRateMultiplier([])).toBe(1);
  });
});