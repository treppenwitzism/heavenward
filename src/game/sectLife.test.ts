import { describe, expect, it } from "vitest";
import { rollCharacter } from "./character";
import { SPIRIT_STONE } from "./definitions/items";
import { addItems, itemCount } from "./inventory";
import { createRng } from "./rng";
import { cultivationRate } from "./simulate";
import {
  joinSect,
  leaveSect,
  makeSectAbode,
  memberRank,
  rankUpNeeds,
  sectAbodeBonus,
  shopBlockedReason,
  tradeBlockedReason,
  tradeWithSect,
} from "./sects";
import { settleSpar } from "./spar";
import { createInitialState } from "./state";
import type { GameState, SectMembership } from "./types";

const SECT = "azure_cloud_pavilion";
const fresh = () => createInitialState(0, rollCharacter(createRng(7)));
const joined = () => joinSect(fresh(), SECT, 0, 1)!;

const withMembership = (s: GameState, patch: Partial<SectMembership>): GameState => {
  const m = s.player.sects.membership!;
  return {
    ...s,
    player: { ...s.player, sects: { ...s.player.sects, membership: { ...m, ...patch } } },
  };
};

const win = (s: GameState, rank: number, times: number): GameState => {
  let next = s;
  for (let i = 0; i < times; i++) next = settleSpar(next, { sectId: SECT, rank }, "victory", null).state;
  return next;
};

describe("rank needs contribution and spar wins", () => {
  it("contribution alone is not enough", () => {
    const s = withMembership(joined(), { earned: 400, points: 500 });
    expect(memberRank(s)).toBe(0);
    expect(shopBlockedReason(s, 4)).toContain("Inner Disciple");
  });

  it("three inner disciples beaten plus enough contribution makes you Inner", () => {
    const s = withMembership(win(joined(), 1, 3), { earned: 400, points: 500 });
    expect(memberRank(s)).toBe(1);
    expect(shopBlockedReason(s, 4)).toBeNull();
  });

  it("wins at a higher rank do not skip a step", () => {
    const s = withMembership(win(joined(), 2, 3), { earned: 2000 });
    expect(memberRank(s)).toBe(0);
  });

  it("reports what is still missing", () => {
    const needs = rankUpNeeds(joined())!;
    expect(needs.next.id).toBe("inner");
    expect(needs.wins.need).toBe(3);
    expect(needs.wins.have).toBe(0);
  });
});

describe("outsider trade", () => {
  const rich = () => addItems(fresh(), [{ id: SPIRIT_STONE, amount: 100 }]);

  it("sells rank-0 goods for spirit stones", () => {
    const before = itemCount(rich(), SPIRIT_STONE);
    const after = tradeWithSect(rich(), SECT, 0)!;
    expect(itemCount(after, "qi_pill")).toBe(1);
    expect(itemCount(after, SPIRIT_STONE)).toBeLessThan(before);
  });

  it("will not sell rank-gated goods to outsiders", () => {
    expect(tradeBlockedReason(rich(), SECT, 4)).toBe("Not sold to outsiders.");
  });

  it("needs the stones", () => {
    expect(tradeBlockedReason(fresh(), SECT, 0)).not.toBeNull();
  });

  it("members use their own shop instead", () => {
    expect(tradeBlockedReason(addItems(joined(), [{ id: SPIRIT_STONE, amount: 100 }]), SECT, 0)).toBe(
      "Use the sect shop.",
    );
  });
});

describe("a sect as your Abode", () => {
  it("gives a cultivation bonus while you are a member", () => {
    const base = joined();
    const abode = makeSectAbode(base)!;
    expect(sectAbodeBonus(base)).toBe(0);
    expect(sectAbodeBonus(abode)).toBeGreaterThan(0);
    expect(cultivationRate(abode)).toBeGreaterThan(cultivationRate(base));
  });

  it("grows with rank", () => {
    const low = makeSectAbode(joined())!;
    const high = withMembership(win(makeSectAbode(joined())!, 1, 3), { earned: 400 });
    expect(sectAbodeBonus(high)).toBeGreaterThan(sectAbodeBonus(low));
  });

  it("ends when you leave the sect", () => {
    const left = leaveSect(makeSectAbode(joined())!)!;
    expect(left.player.sects.abodeSectId).toBeNull();
    expect(sectAbodeBonus(left)).toBe(0);
  });

  it("only members can use a sect as an Abode", () => {
    expect(makeSectAbode(fresh())).toBeNull();
  });
});