import { describe, expect, it } from "vitest";
import { rollCharacter } from "./character";
import { SPIRIT_STONE } from "./definitions/items";
import { visibleLocations } from "./map";
import { itemCount } from "./inventory";
import { createRng } from "./rng";
import {
  discoverSects,
  eliminateBlockedReason,
  eliminateSect,
  isEliminated,
  joinBlockedReason,
  joinSect,
  notorietyOf,
  tradeBlockedReason,
  unmetRequirements,
} from "./sects";
import { sectDef } from "./definitions/sects";
import { createInitialState } from "./state";
import type { GameState } from "./types";

const fresh = (): GameState => createInitialState(0, rollCharacter(createRng(7)));
const kill = (s: GameState, id: string) => eliminateSect(s, id)!.state;

describe("eliminating a sect", () => {
  it("destroys it, loots the treasury and raises Notoriety", () => {
    const s = fresh();
    const after = kill(s, "iron_mountain_lodge");
    expect(isEliminated(after, "iron_mountain_lodge")).toBe(true);
    expect(itemCount(after, SPIRIT_STONE)).toBe(itemCount(s, SPIRIT_STONE) + 1500);
    expect(notorietyOf(after)).toBe(50);
    expect(after.player.sects.ruins?.["iron_mountain_lodge"]).toContain("treasury");
  });

  it("cannot be done twice, or to your own sect", () => {
    const after = kill(fresh(), "iron_mountain_lodge");
    expect(eliminateBlockedReason(after, "iron_mountain_lodge")).toContain("destroyed");
    const member = joinSect(fresh(), "azure_cloud_pavilion", 0, 1)!;
    expect(eliminateBlockedReason(member, "azure_cloud_pavilion")).toContain("Leave first");
    expect(eliminateSect(member, "azure_cloud_pavilion")).toBeNull();
  });

  it("gives you the sect's techniques", () => {
    const s = discoverSects(fresh(), ["silent_blade_temple"]);
    const after = kill(s, "silent_blade_temple");
    expect(after.player.external.learned).toContain("saint_sword_echo");
  });

  it("makes righteous sects refuse you, but not neutral ones", () => {
    const after = kill(fresh(), "iron_mountain_lodge");
    expect(joinBlockedReason(after, "azure_cloud_pavilion")).toContain("nothing to do");
    expect(tradeBlockedReason(after, "azure_cloud_pavilion", 0)).toContain("nothing to do");
    expect(joinBlockedReason(after, "verdant_spring_hall")).toContain("nothing to do");
    const withNeutral = discoverSects(after, ["silent_blade_temple"]);
    expect(joinBlockedReason(withNeutral, "silent_blade_temple")).not.toContain("nothing to do");
  });

  it("expels you from a righteous sect once you are notorious", () => {
    const member = joinSect(fresh(), "azure_cloud_pavilion", 0, 1)!;
    const after = eliminateSect(member, "iron_mountain_lodge")!;
    expect(after.state.player.sects.membership).toBeNull();
    expect(after.note).toContain("expels you");
  });

  it("does not make you notorious for destroying a demonic sect", () => {
    const s = discoverSects(fresh(), ["crimson_flame_sect"]);
    expect(notorietyOf(kill(s, "crimson_flame_sect"))).toBe(0);
  });

  it("waives element and weapon requirements for demonic sects once notorious", () => {
    const notorious = kill(fresh(), "iron_mountain_lodge");
    const unmet = unmetRequirements(notorious, sectDef("crimson_flame_sect"));
    expect(unmet.some((u) => u.includes("mastery"))).toBe(false);
  });

  it("turns its map marker into a ruin", () => {
    const after = kill(fresh(), "iron_mountain_lodge");
    const marker = visibleLocations(after, "eastern_vale").find((l) => l.id === "sect:iron_mountain_lodge");
    expect(marker?.ruined).toBe(true);
    expect(marker?.tone).toBe("unknown");
  });
});