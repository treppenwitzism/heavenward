import { describe, expect, it } from "vitest";
import { rollCharacter } from "./character";
import { SPIRIT_STONE } from "./definitions/items";
import { BOSS_REGION } from "./definitions/map";
import { BOSS_RAIDS } from "./definitions/raids";
import { addItems, itemCount } from "./inventory";
import {
  attemptBribe,
  attemptParley,
  bribeBlockedReason,
  bribeCost,
  bossRealm,
  parleyBlockedReason,
  parleyChance,
  parleyOf,
} from "./parley";
import { unlockRaid } from "./raids";
import { createRng } from "./rng";
import { createInitialState } from "./state";
import type { GameState, PhysiqueState } from "./types";

const BOSS = BOSS_RAIDS[0].id;
const fresh = () => createInitialState(0, rollCharacter(createRng(7)));

const atBoss = (physique?: PhysiqueState): GameState => {
  const s = unlockRaid(fresh(), BOSS)!;
  return {
    ...s,
    player: {
      ...s.player,
      realmIndex: bossRealm(BOSS),
      physique: physique ?? { id: "mortal_frame", comprehension: 25 },
      position: { region: BOSS_REGION[BOSS], x: 0, y: 0, at: `boss:${BOSS}` },
    },
  };
};

const later = (s: GameState, ms: number): GameState => ({
  ...s,
  meta: { ...s.meta, lastSimulatedAt: s.meta.lastSimulatedAt + ms },
});

describe("when you can talk", () => {
  it("needs the boss to be known and you to be at the lair", () => {
    expect(parleyBlockedReason(fresh(), BOSS)).not.toBeNull();
    expect(parleyBlockedReason(atBoss(), BOSS)).toBeNull();
  });
});

describe("the parley check", () => {
  it("is never a sure thing", () => {
    const best = atBoss({ id: "dao_embracing", comprehension: 100 });
    expect(parleyChance(best, BOSS)).toBeLessThanOrEqual(0.9);
    expect(parleyChance(atBoss(), BOSS)).toBeLessThan(0.6);
  });

  it("rises with Comprehension", () => {
    const sharp = atBoss({ id: "clear_sky_mind", comprehension: 70 });
    expect(parleyChance(sharp, BOSS)).toBeGreaterThan(parleyChance(atBoss(), BOSS));
  });

  it("sometimes fails, and a failure starts the boss fight", () => {
    let successes = 0;
    let fights = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const after = attemptParley(atBoss(), BOSS, seed)!;
      if (after.player.battle) fights++;
      else successes++;
    }
    expect(fights).toBeGreaterThan(0);
    expect(successes).toBeLessThan(300);
  });

  it("a success skips the fight, leaves the boss uncleared and records a hint", () => {
    let won: GameState | null = null;
    for (let seed = 1; seed <= 300 && !won; seed++) {
      const after = attemptParley(atBoss(), BOSS, seed)!;
      if (!after.player.battle) won = after;
    }
    expect(won).not.toBeNull();
    expect(won!.player.raids.cleared).not.toContain(BOSS);
    expect(parleyOf(won!).notes[BOSS]).toContain("peace");
  });

  it("locks the boss out of talks for a while, success or not", () => {
    const after = attemptParley(atBoss(), BOSS, 1)!;
    const idle = { ...after, player: { ...after.player, battle: null } };
    expect(parleyBlockedReason(idle, BOSS)).toContain("not talk again");
    expect(parleyBlockedReason(later(idle, 3_700_000), BOSS)).toBeNull();
  });

  it("pays the goodwill gift only the first time", () => {
    const rich = addItems(atBoss(), [{ id: SPIRIT_STONE, amount: 0 }]);
    let first: GameState | null = null;
    for (let seed = 1; seed <= 300 && !first; seed++) {
      const after = attemptParley(rich, BOSS, seed)!;
      if (!after.player.battle) first = after;
    }
    expect(first).not.toBeNull();
    expect(itemCount(first!, SPIRIT_STONE)).toBeGreaterThan(itemCount(rich, SPIRIT_STONE));

    const again = later(first!, 3_700_000);
    for (let seed = 1; seed <= 300; seed++) {
      const after = attemptParley(again, BOSS, seed)!;
      if (!after.player.battle) {
        expect(itemCount(after, SPIRIT_STONE)).toBe(itemCount(again, SPIRIT_STONE));
        return;
      }
    }
    throw new Error("no second success found");
  });
});

describe("bribes", () => {
  const stocked = () => addItems(atBoss(), [{ id: SPIRIT_STONE, amount: 10_000 }]);

  it("cost stones, skip the fight and leave the boss uncleared", () => {
    const before = itemCount(stocked(), SPIRIT_STONE);
    const after = attemptBribe(stocked(), BOSS)!;
    expect(after.player.battle).toBeNull();
    expect(itemCount(after, SPIRIT_STONE)).toBe(before - bribeCost(BOSS));
    expect(after.player.raids.cleared).not.toContain(BOSS);
    expect(parleyOf(after).notes[BOSS]).toContain("look the other way");
  });

  it("need the stones", () => {
    expect(bribeBlockedReason(atBoss(), BOSS)).toContain("costs");
  });

  const story = BOSS_RAIDS.find((b) => b.noBribe);
  it.skipIf(!story)("cannot buy off a story boss", () => {
    const s = unlockRaid(fresh(), story!.id)!;
    const here: GameState = {
      ...s,
      player: {
        ...s.player,
        realmIndex: bossRealm(story!.id),
        position: { region: BOSS_REGION[story!.id], x: 0, y: 0, at: `boss:${story!.id}` },
      },
    };
    const rich = addItems(here, [{ id: SPIRIT_STONE, amount: 10_000 }]);
    expect(bribeBlockedReason(rich, story!.id)).toBe("This one cannot be bought.");
  });
});