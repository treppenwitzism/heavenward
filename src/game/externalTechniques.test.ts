import { describe, expect, it } from "vitest";
import { CONFIG } from "./config";
import { EXTERNAL_TECHNIQUES, externalTechniqueDef } from "./definitions/externalTechniques";
import { REALMS } from "./definitions/realms";
import {
  equipExternal,
  externalLearnBlockedReason,
  externalPowerContribution,
  startLearningExternal,
  unequipExternal,
} from "./externalTechniques";
import { simulate } from "./simulate";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";
import type { GameState } from "./types";

const sec = (s: number) => s * 1000;
const start = () => createInitialState(0, TEST_CHARACTER); 

const withClearBone = (s: GameState): GameState => ({
  ...s,
  player: { ...s.player, rootBone: { tierId: "clear", weapon: "sword" } },
});

describe("external technique catalogue", () => {
  it("has unique ids and valid realms", () => {
    const ids = EXTERNAL_TECHNIQUES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of EXTERNAL_TECHNIQUES) {
      expect(REALMS.some((r) => r.id === t.minRealmId)).toBe(true);
    }
  });
});

describe("learning external techniques", () => {
  it("is blocked by realm and mastery", () => {
    const def = externalTechniqueDef("azure_tide_sword");
    expect(externalLearnBlockedReason(start(), def)).toBe("Requires Foundation Establishment");

    const s = start();
    const inFoundation = { ...s, player: { ...s.player, realmIndex: 1 } };
    expect(externalLearnBlockedReason(inFoundation, def)).toBe(
      "Requires Water mastery 20 (you have 0)",
    );
  });

  it("is faster for arts matching your Root Bone", () => {
    const base = withClearBone(start());
    const matching = simulate(startLearningExternal(base, "basic_sword")!, sec(600)).state;
    const other = simulate(startLearningExternal(base, "basic_saber")!, sec(600)).state;
    expect(matching.player.external.progress["basic_sword"]).toBeCloseTo(690);
    expect(other.player.external.progress["basic_saber"]).toBe(600);
  });

  it("learns, then auto-equips into a free slot", () => {
    const { state } = simulate(startLearningExternal(start(), "basic_sword")!, sec(900));
    expect(state.player.external.learned).toEqual(["basic_sword"]);
    expect(state.player.external.equipped).toEqual(["basic_sword"]);
    expect(state.player.external.learningId).toBeNull();
  });

  it("learns but does not equip when every slot is full", () => {
    const s = start();
    const ids = ["basic_fist", "basic_staff", "basic_spear"];
    const full: GameState = {
      ...s,
      player: {
        ...s.player,
        external: { learned: ids, equipped: ids, learningId: null, progress: {} },
      },
    };
    const { state } = simulate(startLearningExternal(full, "basic_sword")!, sec(900));
    expect(state.player.external.learned).toContain("basic_sword");
    expect(state.player.external.equipped).toHaveLength(CONFIG.externalTechniqueSlots);
    expect(state.player.external.equipped).not.toContain("basic_sword");
  });
});

describe("equipping arts", () => {
  const learned = (): GameState => {
    const s = start();
    return {
      ...s,
      player: {
        ...s.player,
        external: { learned: ["basic_sword"], equipped: [], learningId: null, progress: {} },
      },
    };
  };

  it("equips and unequips learned arts only", () => {
    expect(equipExternal(start(), "basic_sword")).toBeNull();
    const equipped = equipExternal(learned(), "basic_sword")!;
    expect(equipped.player.external.equipped).toEqual(["basic_sword"]);
    expect(equipExternal(equipped, "basic_sword")).toBeNull();
    expect(unequipExternal(equipped, "basic_sword")!.player.external.equipped).toEqual([]);
  });
});

describe("externalPowerContribution", () => {
  it("is the base power for a neutral art with no bonuses", () => {
    const def = externalTechniqueDef("basic_sword");
    expect(externalPowerContribution(start().player, def)).toBeCloseTo(0.1);
  });

  it("adds the Root Bone bonus for matching arts", () => {
    const def = externalTechniqueDef("basic_sword");
    expect(externalPowerContribution(withClearBone(start()).player, def)).toBeCloseTo(0.105);
  });

  it("adds elemental mastery synergy above 20", () => {
    const s = start();
    const adept = {
      ...s.player,
      elementalMastery: { ...s.player.elementalMastery, water: 60 },
    };
    expect(externalPowerContribution(adept, externalTechniqueDef("azure_tide_sword"))).toBeCloseTo(0.22);
  });
});