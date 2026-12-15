import { describe, expect, it } from "vitest";
import { rollCharacter } from "./character";
import { SPIRIT_STONE } from "./definitions/items";
import { PLACES, VILLAGE_GOODS, placeDef } from "./definitions/places";
import { BOSS_RAIDS } from "./definitions/raids";
import { addItems, itemCount } from "./inventory";
import { visibleLocations } from "./map";
import {
    boardBlockedReason,
    buyAtVillage,
    buyRumour,
    discoverPlace,
    isPlaceKnown,
    placesOf,
    postBounties,
    rumourBlockedReason,
    rumourCost,
} from "./places";
import { unlockRaid } from "./raids";
import { createRng } from "./rng";
import { createInitialState } from "./state";

const fresh = () => createInitialState(0, rollCharacter(createRng(7)));
const withStones = (n: number) => addItems(fresh(), [{ id: SPIRIT_STONE, amount: n }]);

describe("places on the map", () => {
    it("villages are known, caves and shrines are hidden until found", () => {
        expect(isPlaceKnown(fresh(), placeDef("willow_ford"))).toBe(true);
        expect(isPlaceKnown(fresh(), placeDef("echoing_cave"))).toBe(false);

        const ids = (s = fresh()) => visibleLocations(s, "eastern_vale").map((l) => l.id);
        expect(ids()).toContain("place:willow_ford");
        expect(ids()).not.toContain("place:echoing_cave");

        const found = discoverPlace(fresh(), "echoing_cave");
        const cave = visibleLocations(found, "eastern_vale").find((l) => l.id === "place:echoing_cave");
        expect(cave).toMatchObject({ kind: "cave", tone: "unknown" });
    });
});

describe("village trade", () => {
    it("sells goods for spirit stones", () => {
        const before = itemCount(withStones(100), SPIRIT_STONE);
        const after = buyAtVillage(withStones(100), 0)!;
        expect(itemCount(after, VILLAGE_GOODS[0].itemId)).toBe(1);
        expect(itemCount(after, SPIRIT_STONE)).toBe(before - VILLAGE_GOODS[0].price);
    });

    it("needs the stones", () => {
        expect(buyAtVillage(fresh(), 0)).toBeNull();
    });
});

describe("rumours", () => {
    it("cost stones and reveal something new", () => {
        const start = withStones(1000);
        const known = (s: typeof start) => placesOf(s).found.length + s.player.raids.unlocked.length;
        const next = buyRumour(start, 1)!;
        expect(known(next)).toBe(known(start) + 1);
        expect(placesOf(next).lastRumour).toBeTruthy();
        expect(itemCount(next, SPIRIT_STONE)).toBe(itemCount(start, SPIRIT_STONE) - rumourCost(start));
    });

    it("run dry once everything is known", () => {
        let s = withStones(1000);
        for (const p of PLACES) s = discoverPlace(s, p.id);
        for (const b of BOSS_RAIDS) s = unlockRaid(s, b.id) ?? s;
        expect(rumourBlockedReason(s)).toContain("nothing new");
    });
});

describe("bounty board", () => {
    it("posts a stone bounty on a known boss, once", () => {
        const s = unlockRaid(fresh(), BOSS_RAIDS[0].id)!;
        expect(boardBlockedReason(s)).toBeNull();

        const posted = postBounties(s)!;
        expect(posted.player.raids.bounties[BOSS_RAIDS[0].id][0].id).toBe(SPIRIT_STONE);
        expect(postBounties(posted)).toBeNull();
    });

    it("has nothing to post with no known bosses", () => {
        expect(boardBlockedReason(fresh())).not.toBeNull();
    });
});