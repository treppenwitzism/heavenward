import { describe, expect, it } from "vitest";
import { rollCharacter, rollPhysique } from "./character";
import { CONFIG } from "./config";
import { PHYSIQUES, comprehensionRank, physiqueDef } from "./definitions/physique";
import { comprehensionLearning, comprehensionOf, physiqueOf } from "./physique";
import { createRng } from "./rng";
import { cultivationRate } from "./simulate";
import { createInitialState } from "./state";
import type { GameState, PhysiqueState } from "./types";

const fresh = () => createInitialState(0, rollCharacter(createRng(7)));
const with_ = (s: GameState, physique: PhysiqueState | undefined): GameState => ({
  ...s,
  player: { ...s.player, physique },
});

describe("physique rolls", () => {
  it("chances add up to 100", () => {
    expect(PHYSIQUES.reduce((sum, p) => sum + p.weight, 0)).toBeCloseTo(100);
  });

  it("always rolls Comprehension inside the physique's range", () => {
    for (let seed = 1; seed <= 500; seed++) {
      const rolled = rollPhysique(createRng(seed));
      const def = physiqueDef(rolled.id);
      expect(rolled.comprehension).toBeGreaterThanOrEqual(def.minComprehension);
      expect(rolled.comprehension).toBeLessThanOrEqual(def.maxComprehension);
    }
  });

  it("most rolls are common and the rare ones do show up", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 5000; seed++) seen.add(rollPhysique(createRng(seed)).id);
    expect(seen.has("mortal_frame")).toBe(true);
    expect(seen.has("azure_dragon_bone")).toBe(true);
  });

  it("every new character has a physique", () => {
    expect(fresh().player.physique).toBeDefined();
  });
});

describe("old saves", () => {
  it("read as a plain Mortal Frame at Comprehension 25", () => {
    const old = with_(fresh(), undefined);
    expect(physiqueOf(old.player).def.id).toBe("mortal_frame");
    expect(comprehensionOf(old.player)).toBe(25);
    expect(comprehensionLearning(old.player)).toBe(1);
  });
});

describe("what a physique does", () => {
  it("Nine-Yin Vessel raises the Qi rate", () => {
    const plain = with_(fresh(), { id: "mortal_frame", comprehension: 25 });
    const vessel = with_(fresh(), { id: "nine_yin_vessel", comprehension: 45 });
    expect(cultivationRate(vessel)).toBeCloseTo(cultivationRate(plain) * 1.2);
  });

  it("Comprehension speeds up learning, up to the configured bonus", () => {
    const at = (c: number) =>
      comprehensionLearning(with_(fresh(), { id: "mortal_frame", comprehension: c }).player);
    expect(at(100)).toBeCloseTo(1 + CONFIG.comprehensionLearning);
    expect(at(60)).toBeGreaterThan(at(30));
    expect(at(0)).toBeLessThan(1);
    expect(at(0)).toBeGreaterThan(0.9);
  });

  it("ranks Comprehension", () => {
    expect(comprehensionRank(10)).toBe("Dull");
    expect(comprehensionRank(25)).toBe("Average");
    expect(comprehensionRank(60)).toBe("Keen");
    expect(comprehensionRank(100)).toBe("Peerless");
  });
});