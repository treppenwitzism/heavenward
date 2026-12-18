import { describe, expect, it } from "vitest";
import { rollCharacter } from "./character";
import { SPIRIT_STONE } from "./definitions/items";
import { inheritanceDef } from "./definitions/inheritance";
import { REALMS } from "./definitions/realms";
import {
  attemptStudy,
  discoverRealm,
  grantLegacy,
  inheritanceOf,
  studyBlockedReason,
  studyStatus,
} from "./inheritance";
import { addItems, itemCount } from "./inventory";
import { createRng } from "./rng";
import { createInitialState } from "./state";
import { positionOf } from "./travel";
import type { GameState } from "./types";

const REALM = "sword_saint_cave";

const atRealm = (comprehension = 25, stones = 1000): GameState => {
  const base = createInitialState(0, rollCharacter(createRng(7)));
  const found = discoverRealm(base, REALM);
  const withStones = addItems(found, [{ id: SPIRIT_STONE, amount: stones }]);
  return {
    ...withStones,
    player: {
      ...withStones.player,
      realmIndex: REALMS.findIndex((r) => r.id === inheritanceDef(REALM).minRealmId),
      physique: { id: "mortal_frame", comprehension },
      position: { region: positionOf(withStones.player).region, x: 0, y: 0, at: `realm:${REALM}` },
    },
  };
};

const later = (s: GameState, ms: number): GameState => ({
  ...s,
  meta: { ...s.meta, lastSimulatedAt: s.meta.lastSimulatedAt + ms },
});

describe("studying an entrance", () => {
  it("needs the realm to be found, and you to be there", () => {
    const base = createInitialState(0, rollCharacter(createRng(7)));
    expect(studyBlockedReason(base, REALM)).not.toBeNull();
    expect(studyBlockedReason(atRealm(), REALM)).toBeNull();
  });

  it("needs the stones", () => {
    expect(studyBlockedReason(atRealm(25, 0), REALM)).toContain("costs");
  });

  it("costs stones and takes time before the result is readable", () => {
    const before = atRealm();
    const after = attemptStudy(before, REALM, 1)!;
    expect(itemCount(after, SPIRIT_STONE)).toBe(itemCount(before, SPIRIT_STONE) - 50);
    expect(studyStatus(after, REALM).phase).toBe("studying");
    expect(studyStatus(later(after, 31 * 60_000), REALM).phase).toBe("done");
  });

  it("can only be done once", () => {
    const after = attemptStudy(atRealm(), REALM, 1)!;
    expect(studyBlockedReason(after, REALM)).toContain("already studied");
    expect(attemptStudy(after, REALM, 2)).toBeNull();
  });

  it("depends on Comprehension, and a low one never reads the rewards", () => {
    const tiers = (c: number) => {
      const counts = [0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const done = later(attemptStudy(atRealm(c), REALM, seed)!, 31 * 60_000);
        const status = studyStatus(done, REALM);
        if (status.phase === "done") counts[status.tier]++;
      }
      return counts;
    };
    const low = tiers(25);
    const high = tiers(100);
    expect(low[2]).toBe(0);
    expect(low[0]).toBeGreaterThan(0);
    expect(high[2]).toBeGreaterThan(200);
  });

  it("is kept when the realm is cleared", () => {
    const studied = attemptStudy(atRealm(), REALM, 1)!;
    const realm = inheritanceDef(REALM);
    const { state } = grantLegacy(studied, realm, realm.paths[0]);
    expect(inheritanceOf(state.player).studies?.[REALM]).toBeDefined();
    expect(inheritanceOf(state.player).cleared).toContain(REALM);
  });
});