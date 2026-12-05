import { describe, expect, it } from "vitest";
import { itemDef } from "./definitions/items";
import { BOSS_RAIDS, ENEMY_TEMPLATES, RAID_TIERS } from "./definitions/raids";
import { REALMS } from "./definitions/realms";
import { currentInjury } from "./effects";
import { itemCount } from "./inventory";
import {
  generateOffer,
  offerEnemy,
  raidBlockedReason,
  runRaid,
  runRounds,
  unlockRaid,
  type RaidTarget,
} from "./raids";
import { createRng } from "./rng";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";
import type { GameState } from "./types";

const start = () => createInitialState(0, TEST_CHARACTER); // Power 100
// Foundation, last stage: Power 1040
const strong = (): GameState => {
  const s = start();
  return { ...s, player: { ...s.player, realmIndex: 1, stageIndex: 3 } };
};
const dummy = (power: number) => ({ name: "Dummy", power, element: null, moves: ["Poke"] });

const chief: RaidTarget = { kind: "boss", id: "crimson_ridge_chief" };

describe("boss raid catalogue", () => {
  it("has valid ids, realms, rounds, recoveries and rewards", () => {
    const ids = BOSS_RAIDS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const raid of BOSS_RAIDS) {
      expect(REALMS.some((r) => r.id === raid.minRealmId)).toBe(true);
      expect(raid.rounds.length).toBeGreaterThan(0);
      for (const round of raid.rounds) {
        expect(round.enemy.power).toBeGreaterThan(0);
        expect(round.enemy.moves.length).toBeGreaterThan(0);
        expect(round.recovery ?? 0).toBeGreaterThanOrEqual(0);
        expect(round.recovery ?? 0).toBeLessThanOrEqual(1);
      }
      for (const reward of raid.rewards) expect(() => itemDef(reward.id)).not.toThrow();
    }
  });
});

describe("generated offers", () => {
  it("are repeatable and stay inside the tier's range", () => {
    RAID_TIERS.forEach((tier, index) => {
      for (let seed = 0; seed < 200; seed++) {
        const offer = generateOffer(seed, tier, index);
        expect(offer).toEqual(generateOffer(seed, tier, index));
        expect(offer.ratio).toBeGreaterThanOrEqual(tier.minRatio);
        expect(offer.ratio).toBeLessThanOrEqual(tier.maxRatio);
      }
    });
  });

  it("scale with realm progress plus the assumed bonus", () => {
    const offer = { tier: RAID_TIERS[1], template: ENEMY_TEMPLATES[0], ratio: 1 };
    expect(offerEnemy(start(), offer).power).toBeCloseTo(120); // 100 x 1.2
  });
});

describe("runRounds", () => {
  it("wins against weak enemies and carries on through every round", () => {
    const rounds = [
      { label: "A", enemy: dummy(10) },
      { label: "B", enemy: dummy(10), recovery: 0.5 },
    ];
    const outcome = runRounds(start(), rounds, createRng(1));
    expect(outcome.result).toBe("victory");
    expect(outcome.roundsCleared).toBe(2);
    expect(outcome.injury).toBeNull();
    expect(outcome.events.some((e) => e.kind === "recovery")).toBe(true);
    expect(outcome.events.filter((e) => e.kind === "round")).toHaveLength(2);
  });

  it("loses badly against an overwhelming enemy, with a severe injury", () => {
    const outcome = runRounds(start(), [{ label: "A", enemy: dummy(1000) }], createRng(1));
    expect(outcome.result).toBe("defeat");
    expect(outcome.roundsCleared).toBe(0);
    expect(outcome.injury).toBe("severe");
  });
});

describe("boss raids", () => {
  it("are locked until their location is known", () => {
    expect(raidBlockedReason(start(), chief)).toBe("Location unknown");
    expect(runRaid(start(), chief, 1)).toBeNull();
    const unlocked = unlockRaid(start(), "crimson_ridge_chief")!;
    expect(raidBlockedReason(unlocked, chief)).toBeNull();
    expect(unlockRaid(unlocked, "crimson_ridge_chief")).toBeNull(); // already unlocked
  });

  it("also need the minimum realm", () => {
    const unlocked = unlockRaid(start(), "hollow_moon_sect")!;
    expect(raidBlockedReason(unlocked, { kind: "boss", id: "hollow_moon_sect" })).toBe(
      "Requires Foundation Establishment",
    );
  });

  it("stay available after a defeat, which injures you and pays nothing", () => {
    const unlocked = unlockRaid(start(), "crimson_ridge_chief")!;
    const result = runRaid(unlocked, chief, 12345)!;
    expect(result.report.result).toBe("defeat");
    expect(result.report.rewards).toEqual([]);
    expect(result.state.player.raids.unlocked).toContain("crimson_ridge_chief");
    expect(result.state.player.raids.cleared).toEqual([]);
    expect(currentInjury(result.state.player.effects)?.id).toBe("injury_severe");
    expect(result.state.player.raids.offerSeed).toBe(12345);
    expect(itemCount(result.state, "spirit_stone")).toBe(0);
  });

  it("pay once and move to cleared after a victory", () => {
    const unlocked = unlockRaid(strong(), "crimson_ridge_chief")!;
    const result = runRaid(unlocked, chief, 99)!;
    expect(result.report.result).toBe("victory");
    expect(result.state.player.raids.unlocked).toEqual([]);
    expect(result.state.player.raids.cleared).toEqual(["crimson_ridge_chief"]);
    expect(itemCount(result.state, "spirit_stone")).toBe(150);
    expect(itemCount(result.state, "beast_hide_armor")).toBe(1);
    expect(currentInjury(result.state.player.effects)).toBeUndefined();
    expect(raidBlockedReason(result.state, chief)).toBe("Already cleared");
  });

  it("play the named boss's dialogue", () => {
    const unlocked = unlockRaid(strong(), "crimson_ridge_chief")!;
    const { report } = runRaid(unlocked, chief, 99)!;
    const spoken = report.events.filter((e) => e.kind === "dialogue");
    expect(spoken.length).toBeGreaterThan(0);
    expect(spoken.every((e) => e.speaker === "Gao Tianlei")).toBe(true);
  });

  it("ends every raid with a named final opponent", () => {
    for (const raid of BOSS_RAIDS) {
      const boss = raid.rounds[raid.rounds.length - 1].enemy;
      expect(boss.name.length).toBeGreaterThan(0);
      expect(boss.title).toBeDefined();
    }
  });
});

describe("generated raids", () => {
  it("run, report, and refresh the offers", () => {
    const result = runRaid(start(), { kind: "generated", tier: "easy" }, 777)!;
    expect(result.report.kind).toBe("generated");
    expect(result.report.totalRounds).toBe(1);
    expect(result.state.player.raids.offerSeed).toBe(777);
  });
});