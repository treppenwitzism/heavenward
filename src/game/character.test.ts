import { describe, expect, it } from "vitest";
import { rollCharacter, startingMastery } from "./character";
import {
  ELEMENT_IDS,
  ELEMENTS,
  ROOT_BONE_TIERS,
  ROOT_GRADES,
  masteryRank,
  rootGrade,
} from "./definitions/innate";
import { createRng } from "./rng";
import { cultivationRate } from "./simulate";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("definition tables", () => {
  it("have weights that add up to 100", () => {
    expect(sum(ROOT_GRADES.map((g) => g.weight))).toBeCloseTo(100);
    expect(sum(ROOT_BONE_TIERS.map((t) => t.weight))).toBeCloseTo(100);
    expect(sum(ELEMENT_IDS.map((id) => ELEMENTS[id].weight))).toBeCloseTo(100);
  });
});

describe("createRng", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 20; i++) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("rollCharacter", () => {
  it("is repeatable for a given seed", () => {
    expect(rollCharacter(createRng(5))).toEqual(rollCharacter(createRng(5)));
  });

  it("always follows the element rules", () => {
    const rng = createRng(7);
    let immortals = 0;
    for (let i = 0; i < 5000; i++) {
      const { root } = rollCharacter(rng);
      const grade = rootGrade(root.gradeId);
      expect(new Set(root.elements).size).toBe(root.elements.length);
      expect(root.elements.length).toBeGreaterThanOrEqual(grade.minElements);
      expect(root.elements.length).toBeLessThanOrEqual(grade.maxElements);
      if (grade.id === "immortal") {
        immortals++;
        expect(root.elements).toHaveLength(ELEMENT_IDS.length);
      }
    }
    expect(immortals).toBeGreaterThan(0);
  });

  it("produces grades at the configured frequencies", () => {
    const rng = createRng(2026);
    const n = 100_000;
    const counts: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const id = rollCharacter(rng).root.gradeId;
      counts[id] = (counts[id] ?? 0) + 1;
    }
    for (const grade of ROOT_GRADES) {
      const observed = (counts[grade.id] ?? 0) / n;
      expect(Math.abs(observed - grade.weight / 100)).toBeLessThan(0.006);
    }
  });
});

describe("startingMastery", () => {
  it("gives the primary element full mastery and the others half", () => {
    const mastery = startingMastery({ gradeId: "superior", elements: ["water", "wind"] });
    expect(mastery.water).toBe(20);
    expect(mastery.wind).toBe(10);
    expect(mastery.fire).toBe(0);
  });
});

describe("masteryRank", () => {
  it("matches the GDD bands", () => {
    expect(masteryRank(0)).toBe("Unfamiliar");
    expect(masteryRank(19)).toBe("Unfamiliar");
    expect(masteryRank(20)).toBe("Initiate");
    expect(masteryRank(100)).toBe("Perfected");
  });
});

describe("root and Qi rate", () => {
  it("applies the root multiplier", () => {
    const s = createInitialState(0, TEST_CHARACTER);
    const heaven = {
      ...s,
      player: { ...s.player, root: { gradeId: "heaven" as const, elements: ["fire" as const] } },
    };
    expect(cultivationRate(s)).toBeCloseTo(1.0);
    expect(cultivationRate(heaven)).toBeCloseTo(1.6);
  });
});