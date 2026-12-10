import { describe, expect, it } from "vitest";
import { maxHp } from "./battle";
import { battleAction, startBattle } from "./combat";
import { INHERITANCE_REALMS } from "./definitions/inheritance";
import {
    discoverableRealms,
    discoverRealm,
    inheritanceOf,
    realmBlockedReason,
} from "./inheritance";
import { itemCount } from "./inventory";
import { playerQinggong } from "./qinggong";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";
import type { GameState } from "./types";
import { externalTechniqueDef } from "./definitions/externalTechniques";
import { itemDef } from "./definitions/items";

const REALM = INHERITANCE_REALMS[0];
const atFoundation = (): GameState => {
    const s = createInitialState(0, TEST_CHARACTER);
    return { ...s, player: { ...s.player, realmIndex: 1 } };
};
const found = () => discoverRealm(atFoundation(), REALM.id);
const target = (path: string) => ({ kind: "realm" as const, id: REALM.id, path });

/** Fight to the end as an overwhelming player. */
function win(s: GameState): GameState {
    const b = structuredClone(s.player.battle!);
    b.player.power = b.player.qinggong = 1e6;
    b.player.hpMax = b.player.hp = maxHp(1e6);
    let cur: GameState = { ...s, player: { ...s.player, battle: b } };
    for (let i = 0; i < 50 && cur.player.battle && !cur.player.battle.result; i++) {
        cur = battleAction(cur, { kind: "attack" })!;
    }
    return cur;
}

describe("inheritance realms", () => {
    it("can only be found once you reach their realm", () => {
        expect(discoverableRealms(createInitialState(0, TEST_CHARACTER))).toHaveLength(0);
        expect(discoverableRealms(atFoundation()).length).toBeGreaterThan(0);
    });

    it("cannot be entered before they are found", () => {
        expect(realmBlockedReason(atFoundation(), REALM.id)).toBe("Location unknown");
        expect(startBattle(atFoundation(), target("blade"), 1)).toBeNull();
    });

    it("start one multi-round fight that cannot be fled", () => {
        const s = startBattle(found(), target("blade"), 1)!;
        expect(s.player.battle!.canFlee).toBe(false);
        expect(s.player.battle!.rounds).toHaveLength(REALM.trial.length + REALM.paths[0].rounds.length);
        expect(battleAction(s, { kind: "flee" })).toBeNull();
    });

    it("pay the chosen path's legacy and close the realm", () => {
        const done = win(startBattle(found(), target("blade"), 1)!);
        expect(done.player.battle!.result).toBe("victory");
        expect(done.player.external.learned).toContain("saint_sword_echo");
        expect(inheritanceOf(done.player).cleared).toContain(REALM.id);
        expect(realmBlockedReason(done, REALM.id)).toBe("Already explored");
        expect(itemCount(done, "spirit_stone")).toBeGreaterThanOrEqual(700); // 400 + 300
    });

    it("leave the other path's legacy out of reach", () => {
        const done = win(startBattle(found(), target("body"), 1)!);
        expect(done.player.external.learned).not.toContain("saint_sword_echo");
        expect(inheritanceOf(done.player).bonuses.qinggong).toBeGreaterThan(0);
    });

    it("make a permanent bonus count", () => {
        const before = found();
        const after = win(startBattle(before, target("body"), 1)!);
        expect(playerQinggong(after)).toBeGreaterThan(playerQinggong(before));
    });
});

describe("inheritance rewards", () => {
    it("only name items and arts that exist", () => {
        for (const realm of INHERITANCE_REALMS) {
            for (const item of realm.materials) expect(() => itemDef(item.id)).not.toThrow();
            for (const path of realm.paths) {
                for (const item of path.legacy.items) expect(() => itemDef(item.id)).not.toThrow();
                if (path.legacy.art) expect(() => externalTechniqueDef(path.legacy.art!)).not.toThrow();
            }
        }
    });

    it("hand out the path's unique gear", () => {
        const done = win(startBattle(found(), target("blade"), 1)!);
        expect(itemCount(done, "saint_resting_blade")).toBe(1);
        expect(itemCount(win(startBattle(found(), target("body"), 1)!), "saint_resting_blade")).toBe(0);
    });

    it("lets gear raise Qinggong", () => {
        const s = atFoundation();
        const robed: GameState = {
            ...s,
            player: { ...s.player, equipment: { ...s.player.equipment, attire: "spirit_silk_robe" } },
        };
        expect(playerQinggong(robed)).toBeGreaterThan(playerQinggong(s));
    });
});