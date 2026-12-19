import { describe, expect, it } from "vitest";
import { battleAction, battleBlockedReason, dismissBattle, startBattle } from "./combat";
import { rollCharacter } from "./character";
import { SPIRIT_STONE } from "./definitions/items";
import { eliminationRounds } from "./eliminate";
import { itemCount } from "./inventory";
import { createRng } from "./rng";
import { discoverSects, isEliminated, joinSect, notorietyOf } from "./sects";
import { createInitialState } from "./state";
import type { GameState } from "./types";

const fresh = (): GameState => createInitialState(0, rollCharacter(createRng(7)));
const mighty = (): GameState => {
  const s = fresh();
  return { ...s, player: { ...s.player, realmIndex: 3 } };
};

function play(s: GameState): GameState {
  let cur = s;
  for (let i = 0; i < 2000 && cur.player.battle && !cur.player.battle.result; i++) {
    cur = battleAction(cur, { kind: "attack" })!;
  }
  return cur;
}

const target = (sectId: string) => ({ kind: "eliminate" as const, sectId });

describe("the elimination chain", () => {
  it("runs from disciples to the master, ending on the strongest foe", () => {
    const rounds = eliminationRounds("iron_mountain_lodge");
    expect(rounds).toHaveLength(5);
    expect(rounds[4].enemy.name).toBe("Sect Master");
    expect(rounds[4].enemy.power).toBeGreaterThan(rounds[3].enemy.power);
  });

  it("cannot be fled", () => {
    const fight = startBattle(fresh(), target("iron_mountain_lodge"), 1)!;
    expect(fight.player.battle!.canFlee).toBe(false);
    expect(battleAction(fight, { kind: "flee" })).toBeNull();
  });

  it("is refused against your own sect or one already destroyed", () => {
    const member = joinSect(fresh(), "azure_cloud_pavilion", 0, 1)!;
    expect(battleBlockedReason(member, target("azure_cloud_pavilion"))).toContain("Leave first");
  });
});

describe("the outcome", () => {
  it("a victory destroys the sect and pays out the treasury", () => {
    const before = mighty();
    const end = play(startBattle(before, target("iron_mountain_lodge"), 1)!);
    expect(end.player.battle!.result).toBe("victory");
    expect(isEliminated(end, "iron_mountain_lodge")).toBe(true);
    expect(itemCount(end, SPIRIT_STONE)).toBe(itemCount(before, SPIRIT_STONE) + 1500);
    expect(notorietyOf(end)).toBe(50);
    expect(end.player.battle!.summary!.note).toContain("treasury");

    const done = dismissBattle(end)!;
    expect(done.player.battle).toBeNull();
    expect(isEliminated(done, "iron_mountain_lodge")).toBe(true);
  });

  it("a defeat leaves the sect standing, with no Notoriety", () => {
    const start = discoverSects(fresh(), ["frostpeak_order"]);
    const end = play(startBattle(start, target("frostpeak_order"), 1)!);
    expect(end.player.battle!.result).toBe("defeat");
    expect(isEliminated(end, "frostpeak_order")).toBe(false);
    expect(notorietyOf(end)).toBe(0);
  });
});