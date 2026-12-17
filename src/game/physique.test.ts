import { describe, expect, it } from "vitest";
import { rollCharacter, rollPhysique } from "./character";
import { CONFIG } from "./config";
import { PHYSIQUES, comprehensionRank, physiqueDef } from "./definitions/physique";
import { comprehensionLearning, comprehensionOf, physiqueOf } from "./physique";
import { createRng } from "./rng";
import { cultivationRate } from "./simulate";
import { createInitialState } from "./state";
import type { GameState, PhysiqueState } from "./types";
import type { ExternalTechniqueDef } from "./definitions/externalTechniques";
import type { InternalTechniqueDef } from "./definitions/techniques";
import { externalLearnSpeed, externalPowerContribution } from "./externalTechniques";
import { techniqueLearnSpeed } from "./techniques";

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

describe("physique in learning and combat", () => {
  const sword = { tierId: "profound", weapon: "sword" } as const;
  const build = (physique: PhysiqueState): GameState => {
    const s = with_(fresh(), physique);
    return { ...s, player: { ...s.player, rootBone: sword } };
  };
  const art = { id: "test_art", weapon: "sword", basePower: 1, element: null } as unknown as ExternalTechniqueDef;
  const technique = { element: null } as unknown as InternalTechniqueDef;

  it("Azure Dragon Bone multiplies Root Bone learning for aligned arts", () => {
    const plain = build({ id: "mortal_frame", comprehension: 25 });
    const dragon = build({ id: "azure_dragon_bone", comprehension: 25 });
    expect(externalLearnSpeed(dragon.player, art)).toBeCloseTo(externalLearnSpeed(plain.player, art) * 1.25);
  });

  it("Azure Dragon Bone raises the power bonus of aligned arts", () => {
    const plain = build({ id: "mortal_frame", comprehensionLearning: 25 } as unknown as PhysiqueState);
    const dragon = build({ id: "azure_dragon_bone", comprehension: 25 });
    expect(externalPowerContribution(plain.player, art)).toBeCloseTo(1.12);
    expect(externalPowerContribution(dragon.player, art)).toBeCloseTo(1 + 0.12 * 1.25);
  });

  it("Comprehension speeds up learning arts and techniques", () => {
    const low = build({ id: "mortal_frame", comprehension: 25 });
    const high = build({ id: "mortal_frame", comprehension: 100 });
    expect(externalLearnSpeed(high.player, art)).toBeCloseTo(externalLearnSpeed(low.player, art) * 1.15);
    expect(techniqueLearnSpeed(high.player, technique)).toBeCloseTo(1.15);
    expect(techniqueLearnSpeed(low.player, technique)).toBeCloseTo(1);
  });
});