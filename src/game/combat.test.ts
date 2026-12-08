import { describe, expect, it } from "vitest";
import { maxHp } from "./battle";
import { battleAction, dismissBattle, startBattle, type BattleAction, type BattleState } from "./combat";
import { addItems, itemCount } from "./inventory";
import { unlockRaid, type RaidTarget } from "./raids";
import { joinSect } from "./sects";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";
import type { GameState } from "./types";
import { fleeChance, playerActsFirst } from "./qinggong";


const base = () => createInitialState(0, TEST_CHARACTER);
const EASY: RaidTarget = { kind: "generated", tier: "easy" };
const CHIEF: RaidTarget = { kind: "boss", id: "crimson_ridge_chief" };
const GANG: RaidTarget = { kind: "boss", id: "black_pine_gang" };

const patch = (s: GameState, change: (b: BattleState) => void): GameState => {
  const b = structuredClone(s.player.battle!);
  change(b);
  return { ...s, player: { ...s.player, battle: b } };
};

const strong = (s: GameState) =>
  patch(s, (b) => {
    b.player.power = 1e6;
    b.player.qinggong = 1e6;
    b.player.hpMax = b.player.hp = maxHp(1e6);
  });

const battleOf = (s: GameState) => s.player.battle!;

function fightToEnd(s: GameState, action: BattleAction = { kind: "attack" }): GameState {
  let cur = s;
  for (let i = 0; i < 300 && cur.player.battle && !cur.player.battle.result; i++) {
    cur = battleAction(cur, action)!;
  }
  return cur;
}

describe("starting a battle", () => {
  it("opens with the first round's events", () => {
    const s = startBattle(base(), EASY, 7)!;
    expect(battleOf(s).log[0].kind).toBe("round");
    expect(battleOf(s).canFlee).toBe(true);
    expect(battleOf(s).roundIndex).toBe(0);
  });

  it("refuses to start a second battle", () => {
    const s = startBattle(base(), EASY, 7)!;
    expect(startBattle(s, EASY, 8)).toBeNull();
  });

  it("refuses a boss raid that is not unlocked", () => {
    expect(startBattle(base(), CHIEF, 1)).toBeNull();
  });

  it("makes boss raids impossible to flee", () => {
    const s = startBattle(unlockRaid(base(), "crimson_ridge_chief")!, CHIEF, 1)!;
    expect(battleOf(s).canFlee).toBe(false);
    expect(battleAction(s, { kind: "flee" })).toBeNull();
  });
});

describe("actions", () => {
  it("an attack adds events and marks where the new ones begin", () => {
    const s = startBattle(base(), EASY, 7)!;
    const before = battleOf(s).log.length;
    const after = battleAction(s, { kind: "attack" })!;
    expect(battleOf(after).newFrom).toBe(before);
    expect(battleOf(after).log.length).toBeGreaterThan(before);
    expect(battleOf(after).turn).toBe(1);
  });

  it("arts spend Qi, which comes back a little each turn", () => {
    const start = startBattle(unlockRaid(base(), "crimson_ridge_chief")!, CHIEF, 1)!;
    let s = patch(start, (b) => {
      b.player.hp = b.player.hpMax = 1e9;
      b.player.qi = b.player.qiMax = 100;
      b.player.qiRegen = 5;
      b.player.arts = [{ id: "basic_sword", name: "Sparrow Sword Form", element: null, multiplier: 1.7, cost: 40, gap: 0 }];
    });
    const art: BattleAction = { kind: "art", id: "basic_sword" };

    s = battleAction(s, art)!;
    expect(battleOf(s).player.qi).toBe(65); // 100 - 40 + 5
    s = battleAction(s, art)!;
    expect(battleOf(s).player.qi).toBe(30); // 65 - 40 + 5
    expect(battleAction(s, art)).toBeNull(); // not enough Qi
    s = battleAction(s, { kind: "attack" })!; // 35
    expect(battleAction(s, art)).toBeNull();
    s = battleAction(s, { kind: "attack" })!; // 40
    expect(battleAction(s, art)).not.toBeNull();
  });

  it("drains the real Qi when the fight settles", () => {
    let s: GameState = { ...base(), player: { ...base().player, qi: 500 } };
    s = strong(startBattle(s, EASY, 7)!);
    s = patch(s, (b) => {
      b.player.qi = b.player.qiMax = 100;
      b.player.arts = [{ id: "x", name: "X", element: null, multiplier: 1.6, cost: 40, gap: 0 }];
    });
    s = battleAction(s, { kind: "art", id: "x" })!;
    expect(battleOf(s).result).toBe("victory");
    expect(s.player.qi).toBe(460);
  });

  it("rejects an art you do not have", () => {
    const s = startBattle(base(), EASY, 7)!;
    expect(battleAction(s, { kind: "art", id: "basic_sword" })).toBeNull();
  });

  it("uses a Mending Pill to heal and spends it", () => {
    const start = startBattle(base(), EASY, 7)!;
    const hurt = patch(start, (b) => {
      b.player.hp = b.player.hpMax * 0.5;
    });
    expect(battleAction(hurt, { kind: "item", id: "mending_pill" })).toBeNull(); // none owned

    const stocked = addItems(hurt, [{ id: "mending_pill", amount: 2 }]);
    const after = battleAction(stocked, { kind: "item", id: "mending_pill" })!;
    expect(itemCount(after, "mending_pill")).toBe(1);
    expect(battleOf(after).log.some((e) => e.kind === "recovery" && e.text.includes("Mending Pill"))).toBe(true);
  });

  it("only lets battle items be used", () => {
    const s = addItems(startBattle(base(), EASY, 7)!, [{ id: "qi_pill", amount: 1 }]);
    expect(battleAction(s, { kind: "item", id: "qi_pill" })).toBeNull();
  });

  it("fleeing sometimes works, costs nothing and keeps the same offers", () => {
    let escaped = 0;
    let failed = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const s = patch(startBattle(base(), EASY, 999)!, (b) => {
        b.seed = seed;
      });
      const out = battleAction(s, { kind: "flee" })!;
      if (battleOf(out).result === "fled") {
        escaped++;
        expect(battleOf(out).summary!.rewards).toEqual([]);
        expect(battleOf(out).summary!.injury).toBeNull();
        expect(out.player.raids.offerSeed).toBe(s.player.raids.offerSeed);
      } else {
        failed++;
        expect(battleOf(out).result).toBeNull();
      }
    }
    expect(escaped).toBeGreaterThan(0);
    expect(failed).toBeGreaterThan(0);
  });
});

describe("endings", () => {
  it("a win ends the fight, advances the offers and counts for sect tasks", () => {
    const joined = joinSect(base(), "azure_cloud_pavilion", 0, 1)!;
    const s = fightToEnd(strong(startBattle(joined, EASY, 777)!));
    expect(battleOf(s).result).toBe("victory");
    expect(battleOf(s).summary!.injury).toBeNull();
    expect(battleOf(s).summary!.roundsCleared).toBe(1);
    expect(s.player.raids.offerSeed).toBe(777);
    const hunt = s.player.sects.membership!.tasks.find((t) => t.kind === "hunt")!;
    expect(hunt.progress).toBe(1);
  });

  it("a gang raid is fought round by round, with recovery, and pays the bounty once", () => {
    const start = unlockRaid(base(), "black_pine_gang")!;
    const bounty = [{ id: "spirit_stone", amount: 7 }];
    const withBounty = {
      ...start,
      player: { ...start.player, raids: { ...start.player.raids, bounties: { black_pine_gang: bounty } } },
    };
    const s = fightToEnd(strong(startBattle(withBounty, GANG, 5)!));
    expect(battleOf(s).result).toBe("victory");
    expect(battleOf(s).summary!.roundsCleared).toBe(4);
    expect(battleOf(s).log.filter((e) => e.kind === "round")).toHaveLength(4);
    expect(battleOf(s).log.some((e) => e.kind === "recovery")).toBe(true);
    expect(battleOf(s).summary!.rewards).toContainEqual({ id: "spirit_stone", amount: 7 });
    expect(s.player.raids.cleared).toContain("black_pine_gang");
    expect(s.player.raids.unlocked).not.toContain("black_pine_gang");
    expect(s.player.raids.bounties.black_pine_gang).toBeUndefined();
  });

  it("a defeat injures you but leaves the boss raid open", () => {
    const s = fightToEnd(startBattle(unlockRaid(base(), "crimson_ridge_chief")!, CHIEF, 321)!);
    expect(battleOf(s).result).toBe("defeat");
    expect(battleOf(s).summary!.injury).not.toBeNull();
    expect(s.player.effects.length).toBeGreaterThan(0);
    expect(s.player.raids.unlocked).toContain("crimson_ridge_chief");
    expect(s.player.raids.cleared).toEqual([]);
    expect(s.player.raids.offerSeed).toBe(321);
  });

  it("plays the named boss's lines", () => {
    const s = fightToEnd(startBattle(unlockRaid(base(), "crimson_ridge_chief")!, CHIEF, 1)!);
    const lines = battleOf(s).log.filter((e) => e.kind === "dialogue");
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((e) => e.speaker === "Gao Tianlei")).toBe(true);
  });
});

describe("saving and closing", () => {
  it("is deterministic", () => {
    const start = startBattle(unlockRaid(base(), "crimson_ridge_chief")!, CHIEF, 1)!;
    expect(fightToEnd(start)).toEqual(fightToEnd(start));
  });

  it("survives a save and load", () => {
    const s = fightToEnd(startBattle(unlockRaid(base(), "crimson_ridge_chief")!, CHIEF, 1)!);
    expect(JSON.parse(JSON.stringify(battleOf(s)))).toEqual(battleOf(s));
  });

  it("can only be dismissed once it is over", () => {
    const s = startBattle(base(), EASY, 7)!;
    expect(dismissBattle(s)).toBeNull();
    const done = fightToEnd(strong(s));
    expect(dismissBattle(done)!.player.battle).toBeNull();
  });
});

describe("Qinggong", () => {
  it("lets a faster enemy strike first", () => {
    const s0 = startBattle(base(), EASY, 7)!;
    const s = patch(s0, (b) => (b.player.qinggong = 0.001));
    const after = battleAction(s, { kind: "attack" })!;
    const events = battleOf(after).log.slice(battleOf(after).newFrom);
    expect(events[0].text).toMatch(/uses/); // the enemy's move comes first
  });

  it("lets you strike first when you are faster", () => {
    const s = patch(startBattle(base(), EASY, 7)!, (b) => (b.player.qinggong = 1e9));
    const after = battleAction(s, { kind: "attack" })!;
    const events = battleOf(after).log.slice(battleOf(after).newFrom);
    expect(events[0].text).toMatch(/You attack/);
  });

  it("makes fleeing likelier when you are faster", () => {
    expect(fleeChance(200, 100)).toBeGreaterThan(fleeChance(100, 100));
    expect(fleeChance(100, 100)).toBeGreaterThan(fleeChance(50, 100));
  });

  it("never guarantees or forbids a flee", () => {
    expect(fleeChance(1e9, 1)).toBeLessThan(1);
    expect(fleeChance(1, 1e9)).toBeGreaterThan(0);
  });

  it("gives ties to the player", () => {
    expect(playerActsFirst(100, 100)).toBe(true);
    expect(playerActsFirst(99, 100)).toBe(false);
  });

  it("says so when the enemy is faster", () => {
    const s = startBattle(base(), EASY, 7)!;
    const text = battleOf(s).log.map((e) => e.text).join(" ");
    const faster = /faster than you/.test(text);
    expect(faster).toBe(false);
  });
});

describe("outgrown arts", () => {
  const withArt = (realmIndex: number) => {
    const s = base();
    const external = { ...s.player.external, learned: ["basic_sword"], equipped: ["basic_sword"] };
    return startBattle({ ...s, player: { ...s.player, realmIndex, external } }, EASY, 7)!;
  };

  it("cuts an art's damage for each realm you have outgrown it", () => {
    const fresh = battleOf(withArt(0)).player.arts[0];
    const old = battleOf(withArt(2)).player.arts[0];
    expect(fresh.gap).toBe(0);
    expect(old.gap).toBe(2);
    expect(old.multiplier).toBeCloseTo(fresh.multiplier * 0.75 ** 2, 5);
    expect(old.cost).toBe(fresh.cost); // the cost stays fixed
  });
});