import { describe, expect, it } from "vitest";
import { advanceSpirit, spiritBand, totalSpiritDrain } from "./spirit";

describe("totalSpiritDrain", () => {
  it("is 1 per 30 minutes at first", () => {
    expect(totalSpiritDrain(1800)).toBe(1);
    expect(totalSpiritDrain(7200)).toBe(4); // first 2 hours
  });
  it("speeds up after 2 hours", () => {
    // 5 blocks: 4 + 1 + 0.25
    expect(totalSpiritDrain(9000)).toBeCloseTo(5.25);
  });
});

describe("spiritBand", () => {
  it("matches the GDD bands", () => {
    expect(spiritBand(100)).toEqual({ name: "Clear", rateMultiplier: 1 });
    expect(spiritBand(79).name).toBe("Steady");
    expect(spiritBand(45).name).toBe("Uneasy");
    expect(spiritBand(30)).toEqual({ name: "Turbulent", rateMultiplier: 0.9 });
    expect(spiritBand(10)).toEqual({ name: "Inner Demon Pressure", rateMultiplier: 0.7 });
  });
});

describe("advanceSpirit", () => {
  it("recovers 1 per 5 minutes while resting", () => {
    expect(advanceSpirit(90, 0, 300, 0)).toBeCloseTo(91);
  });
  it("never recovers past 100", () => {
    expect(advanceSpirit(99.9, 0, 3600, 0)).toBe(100);
  });
  it("drains while waiting at the threshold", () => {
    expect(advanceSpirit(100, 0, 1800, 1800)).toBeCloseTo(99);
  });
  it("splits an interval into resting then waiting", () => {
    // 300s rest (+1, capped by 90 -> 91) then 300s waiting (-1/6)
    expect(advanceSpirit(90, 0, 600, 300)).toBeCloseTo(90 + 1 - 300 / 1800);
  });
  it("never drains below the floor", () => {
    expect(advanceSpirit(11, 0, 1e6, 1e6)).toBe(10);
  });
  it("leaves Spirit alone when it is already below the floor", () => {
    expect(advanceSpirit(5, 0, 100, 100)).toBe(5);
  });
});