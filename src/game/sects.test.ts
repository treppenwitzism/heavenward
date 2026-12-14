import { describe, expect, it } from "vitest";
import { BOSS_RAIDS } from "./definitions/raids";
import { itemDef } from "./definitions/items";
import { SECT_RANKS, SECTS, sectDef } from "./definitions/sects";
import { addItems, itemCount } from "./inventory";
import {
  acceptTask,
  buyFromShop,
  claimTask,
  discoverSects,
  joinBlockedReason,
  joinSect,
  leaveSect,
  rankIndex,
  recordSectProgress,
  refreshSectTasks,
  shopBlockedReason,
  taskDone,
  undiscoveredSects,
} from "./sects";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";
import type { GameState, SectMembership, SectTask } from "./types";
import { settleSpar } from "./spar";

const DAY = 24 * 3_600_000;
const base = () => createInitialState(0, TEST_CHARACTER);
const joined = (id = "azure_cloud_pavilion") => joinSect(base(), id, 0, 1)!;
const patch = (s: GameState, change: Partial<SectMembership>): GameState => ({
  ...s,
  player: {
    ...s.player,
    sects: { ...s.player.sects, membership: { ...s.player.sects.membership!, ...change } },
  },
});
const membership = (s: GameState) => s.player.sects.membership!;

describe("joining", () => {
  it("starts with the three open sects known and no membership", () => {
    const s = base();
    expect(s.player.sects.known).toHaveLength(3);
    expect(s.player.sects.membership).toBeNull();
  });

  it("lets you join a known sect with no requirements", () => {
    const s = joined();
    expect(membership(s).sectId).toBe("azure_cloud_pavilion");
    expect(membership(s).points).toBe(0);
    expect(membership(s).tasks.length).toBeGreaterThanOrEqual(3);
  });

  it("refuses an undiscovered sect", () => {
    expect(joinBlockedReason(base(), "crimson_flame_sect")).toContain("haven't discovered");
    expect(joinSect(base(), "crimson_flame_sect", 0, 1)).toBeNull();
  });

  it("refuses a known sect whose requirements you do not meet", () => {
    const s = discoverSects(base(), ["crimson_flame_sect"]);
    expect(joinBlockedReason(s, "crimson_flame_sect")).toContain("Foundation");
  });

  it("lets only one sect at a time", () => {
    expect(joinBlockedReason(joined(), "iron_mountain_lodge")).toContain("Leave");
  });
});

describe("leaving", () => {
  it("forfeits all points and rank; rejoining starts from the bottom", () => {
    let s = patch(joined(), { points: 500, earned: 2000 });
    expect(rankIndex(membership(s).earned)).toBe(2);
    s = leaveSect(s)!;
    expect(s.player.sects.membership).toBeNull();
    s = joinSect(s, "azure_cloud_pavilion", 0, 2)!;
    expect(membership(s).points).toBe(0);
    expect(membership(s).earned).toBe(0);
    expect(rankIndex(membership(s).earned)).toBe(0);
  });
});

describe("task refresh", () => {
  it("does nothing before 24 hours and refreshes at 24 hours", () => {
    const s = joined();
    expect(refreshSectTasks(s, DAY - 1, 2)).toBe(s);
    const r = refreshSectTasks(s, DAY, 2);
    expect(r).not.toBe(s);
    expect(membership(r).tasksRefreshedAt).toBe(DAY);
  });

  it("sometimes adds a special boss task, but only for sects that have boss tasks", () => {
    let azure = 0;
    let verdant = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const a = refreshSectTasks(patch(joined("azure_cloud_pavilion"), { tasksRefreshedAt: 0 }), DAY, seed);
      if (membership(a).tasks.some((t) => t.kind === "boss")) azure++;
      const v = refreshSectTasks(patch(joined("verdant_spring_hall"), { tasksRefreshedAt: 0 }), DAY, seed);
      if (membership(v).tasks.some((t) => t.kind === "boss")) verdant++;
    }
    expect(azure).toBeGreaterThan(0);
    expect(azure).toBeLessThan(150);
    expect(verdant).toBe(0);
  });

  it("keeps an accepted boss task through a refresh", () => {
    const bossTask: SectTask = {
      id: "boss", kind: "boss", target: 1, progress: 0,
      bossId: "crimson_ridge_chief", accepted: true, reward: 600, claimed: false,
    };
    const s = patch(joined(), { tasks: [bossTask] });
    const r = refreshSectTasks(s, DAY, 3);
    expect(membership(r).tasks.filter((t) => t.kind === "boss")).toHaveLength(1);
  });
});

describe("tasks", () => {
  it("pays a delivery task and takes the items", () => {
    let s = joined();
    const task = membership(s).tasks.find((t) => t.kind === "deliver")!;
    expect(claimTask(s, task.id)).toBeNull(); // not enough herbs yet
    s = addItems(s, [{ id: task.itemId!, amount: 50 }]);
    const done = claimTask(s, task.id)!;
    expect(membership(done).points).toBe(task.reward);
    expect(membership(done).earned).toBe(task.reward);
    expect(itemCount(done, task.itemId!)).toBe(50 - task.target);
    expect(claimTask(done, task.id)).toBeNull(); // only once
  });

  it("counts fights and explorations", () => {
    let s = joined();
    const patrol = membership(s).tasks.find((t) => t.kind === "patrol")!;
    for (let i = 0; i < patrol.target; i++) s = recordSectProgress(s, "patrol");
    expect(taskDone(s, membership(s).tasks.find((t) => t.kind === "patrol")!)).toBe(true);
    const hunt = membership(s).tasks.find((t) => t.kind === "hunt")!;
    expect(taskDone(s, hunt)).toBe(false);
  });

  it("boss task: accepting unlocks the raid, clearing the boss completes it", () => {
    const bossTask: SectTask = {
      id: "boss", kind: "boss", target: 1, progress: 0,
      bossId: "crimson_ridge_chief", accepted: false, reward: 600, claimed: false,
    };
    let s = patch(joined(), { tasks: [bossTask] });
    expect(taskDone(s, bossTask)).toBe(false);
    s = acceptTask(s, "boss")!;
    expect(s.player.raids.unlocked).toContain("crimson_ridge_chief");
    expect(claimTask(s, "boss")).toBeNull(); // boss still alive

    s = {
      ...s,
      player: { ...s.player, raids: { ...s.player.raids, unlocked: [], cleared: ["crimson_ridge_chief"] } },
    };
    const claimed = claimTask(s, "boss")!;
    expect(membership(claimed).points).toBe(600);
  });
});

describe("shop", () => {
  it("needs points", () => {
    expect(shopBlockedReason(joined(), 0)).toContain("Not enough");
  });

  it("buys with points", () => {
    const s = buyFromShop(patch(joined(), { points: 100, earned: 100 }), 0)!;
    expect(membership(s).points).toBe(60);
    expect(itemCount(s, "qi_pill")).toBe(1);
  });

  it("gates items behind rank", () => {
    const s = patch(joined(), { points: 500, earned: 100 });
    const index = sectDef("azure_cloud_pavilion").shop.findIndex((e) => e.minRank > 0);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(shopBlockedReason(s, index)).toContain("Requires");
    const earned = patch(s, { earned: 300 });
    expect(shopBlockedReason(earned, index)).toContain("Requires");

    const sectId = earned.player.sects.membership!.sectId;
    let beaten = earned;
    for (let i = 0; i < 3; i++) {
      beaten = settleSpar(beaten, { sectId, rank: 1 }, "victory", null).state;
    }
    expect(shopBlockedReason(beaten, index)).toBeNull();
  });
});

describe("discovery", () => {
  it("adds sects to the known list", () => {
    const s = discoverSects(base(), ["frostpeak_order"]);
    expect(s.player.sects.known).toContain("frostpeak_order");
    expect(undiscoveredSects(s).map((x) => x.id)).not.toContain("frostpeak_order");
  });
});

describe("sect catalogue", () => {
  it("only refers to real boss raids and items", () => {
    const bossIds = BOSS_RAIDS.map((b) => b.id);
    for (const sect of SECTS) {
      for (const id of sect.bossTasks) expect(bossIds).toContain(id);
      for (const entry of sect.shop) {
        expect(() => itemDef(entry.itemId)).not.toThrow();
        expect(entry.minRank).toBeLessThan(SECT_RANKS.length);
      }
    }
  });

  it("has an envoy for every sect that starts hidden", () => {
    for (const sect of SECTS.filter((s) => !s.startsKnown)) expect(sect.envoy).toBeDefined();
  });

  it("has ascending rank thresholds starting at zero", () => {
    expect(SECT_RANKS[0].minEarned).toBe(0);
    for (let i = 1; i < SECT_RANKS.length; i++) {
      expect(SECT_RANKS[i].minEarned).toBeGreaterThan(SECT_RANKS[i - 1].minEarned);
    }
  });
});