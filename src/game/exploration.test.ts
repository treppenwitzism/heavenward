import { describe, expect, it } from "vitest";
import { BOSS_RAIDS } from "./definitions/raids";
import { answerNpc, currentEncounter, explore, exploreBlockedReason } from "./exploration";
import { runRaid } from "./raids";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";
import type { GameState } from "./types";
import { SECTS } from "./definitions/sects";
import { answerSectInvite, currentSectInvite } from "./exploration";
import { maxHp } from "./battle";
import { battleAction } from "./combat";
import { placesOf } from "./places";
import { rollCharacter } from "./character";
import { createRng } from "./rng";

const NOW = 1_000_000;
const base = () => createInitialState(0, TEST_CHARACTER);
const withSeed = (s: GameState, seed: number): GameState => ({
    ...s,
    player: { ...s.player, exploration: { ...s.player.exploration, seed } },
});

function npcState(from: GameState = base()): GameState {
    for (let seed = 1; seed < 2000; seed++) {
        const out = explore(withSeed(from, seed), NOW, 1);
        if (out?.state.player.exploration.pending?.kind === "npc") return out.state;
    }
    throw new Error("no NPC meeting found");
}

const bossIdOf = (s: GameState): string => {
    const pending = s.player.exploration.pending;
    if (pending?.kind !== "npc") throw new Error("no boss NPC waiting");
    return pending.bossId;
};

describe("explore", () => {
    it("is repeatable for the same seed", () => {
        const a = explore(withSeed(base(), 42), NOW, 7);
        const b = explore(withSeed(base(), 42), NOW, 7);
        expect(a).toEqual(b);
    });

    it("starts a cooldown and replaces the seed", () => {
        const out = explore(withSeed(base(), 5), NOW, 99)!;
        expect(out.state.player.exploration.readyAt).toBeGreaterThan(NOW);
        expect(out.state.player.exploration.seed).toBe(99);
        expect(exploreBlockedReason(out.state, NOW)).toContain("catching your breath");
        expect(explore(out.state, NOW, 1)).toBeNull();
    });

    it("is available again once the cooldown ends", () => {
        const out = explore(withSeed(base(), 5), NOW, 99)!;
        const later = out.state.player.exploration.readyAt;
        if (!out.state.player.exploration.pending && !out.state.player.battle) {
            expect(exploreBlockedReason(out.state, later)).toBeNull();
        }
    });

    it("produces every kind of event across many seeds", () => {
        const kinds = new Set<string>();
        for (let seed = 1; seed <= 1500; seed++) {
            kinds.add(explore(withSeed(base(), seed), NOW, 1)!.report.kind);
        }
        for (const k of ["enemy", "resource", "treasure", "epiphany", "inheritance", "quiet", "npc", "sect", "discovery"]) {
            expect(kinds.has(k)).toBe(true);
        }
    });
});

describe("ambushes", () => {
    function ambush() {
        for (let seed = 1; seed < 5000; seed++) {
            const out = explore(withSeed(base(), seed), NOW, 5);
            if (out?.report.kind === "enemy") return out;
        }
        throw new Error("no ambush found");
    }

    it("start an interactive battle that can be fled", () => {
        const battle = ambush().state.player.battle!;
        expect(battle).not.toBeNull();
        expect(battle.canFlee).toBe(true);
        expect(battle.target.kind === "generated" && battle.target.seed !== undefined).toBe(true);
    });

    it("block exploring until the fight is over", () => {
        const out = ambush();
        const afterCooldown = out.state.player.exploration.readyAt + 1;
        expect(exploreBlockedReason(out.state, afterCooldown)).toContain("fight");
    });

    it("leave the raid offers alone when they end", () => {
        const out = ambush();
        const offerSeed = out.state.player.raids.offerSeed;
        const battle = structuredClone(out.state.player.battle!);
        battle.player.power = battle.player.qinggong = 1e6;
        battle.player.hpMax = battle.player.hp = maxHp(1e6);
        const strong: GameState = { ...out.state, player: { ...out.state.player, battle } };

        const done = battleAction(strong, { kind: "attack" })!;
        expect(done.player.battle!.result).toBe("victory");
        expect(done.player.raids.offerSeed).toBe(offerSeed);
    });
});

describe("boss NPC", () => {
    it("waits for an answer and blocks further exploring", () => {
        const s = npcState();
        expect(currentEncounter(s)).not.toBeNull();
        expect(exploreBlockedReason(s, NOW * 10)).toContain("waiting");
    });

    it("never appears once every boss and sect is known", () => {
        const known = base();
        const all: GameState = {
            ...known,
            player: {
                ...known.player,
                raids: { ...known.player.raids, unlocked: BOSS_RAIDS.map((b) => b.id) },
                sects: { ...known.player.sects, known: SECTS.map((s) => s.id) },
            },
        };
        for (let seed = 1; seed <= 500; seed++) {
            expect(explore(withSeed(all, seed), NOW, 1)!.state.player.exploration.pending).toBeNull();
        }
    });

    it("accepting unlocks the raid and saves the bounty", () => {
        const s = npcState();
        const bossId = bossIdOf(s);
        const { bounty } = currentEncounter(s)!.meeting;
        const out = answerNpc(s, true)!;
        expect(out.state.player.raids.unlocked).toContain(bossId);
        expect(out.state.player.raids.bounties[bossId]).toEqual(bounty);
        expect(out.state.player.exploration.pending).toBeNull();
    });

    it("declining unlocks nothing, and the next meeting is different and pays less", () => {
        const s = npcState();
        const bossId = bossIdOf(s);
        const first = currentEncounter(s)!.meeting;
        const declined = answerNpc(s, false)!.state;
        expect(declined.player.raids.unlocked).not.toContain(bossId);
        expect(declined.player.exploration.meetings[bossId]).toBe(1);

        const again: GameState = {
            ...declined,
            player: {
                ...declined.player,
                exploration: { ...declined.player.exploration, pending: { kind: "npc", bossId } },
            },
        };
        const second = currentEncounter(again)!.meeting;
        expect(second.dialogue).not.toBe(first.dialogue);
        const total = (m: typeof first) => m.bounty.reduce((sum, r) => sum + r.amount, 0);
        expect(total(second)).toBeLessThan(total(first));
    });

    it("pays the bounty on top of the raid rewards, once", () => {
        const s = base();
        const strong: GameState = {
            ...s,
            player: {
                ...s.player,
                realmIndex: 1,
                raids: {
                    ...s.player.raids,
                    unlocked: ["crimson_ridge_chief"],
                    bounties: { crimson_ridge_chief: [{ id: "spirit_stone", amount: 7 }] },
                },
            },
        };
        const { state, report } = runRaid(strong, { kind: "boss", id: "crimson_ridge_chief" }, 5)!;
        expect(report.result).toBe("victory");
        expect(report.rewards).toContainEqual({ id: "spirit_stone", amount: 7 });
        expect(state.player.raids.bounties.crimson_ridge_chief).toBeUndefined();
    });
});

describe("NPC catalogue", () => {
    it("has a cheaper bounty on every later meeting", () => {
        for (const boss of BOSS_RAIDS) {
            const m = boss.npc?.meetings;
            if (!m || m.length < 2) continue;
            const total = (x: (typeof m)[number]) => x.bounty.reduce((sum, r) => sum + r.amount, 0);
            for (let i = 1; i < m.length; i++) expect(total(m[i])).toBeLessThan(total(m[i - 1]));
        }
    });
});

describe("sect invitations", () => {
    function inviteState(): GameState {
        for (let seed = 1; seed < 3000; seed++) {
            const out = explore(withSeed(base(), seed), NOW, 1);
            if (out?.state.player.exploration.pending?.kind === "sect") return out.state;
        }
        throw new Error("no sect invitation found");
    }

    it("accepting makes the sect known", () => {
        const s = inviteState();
        const { sect } = currentSectInvite(s)!;
        const out = answerSectInvite(s, true)!;
        expect(out.state.player.sects.known).toContain(sect.id);
        expect(out.state.player.exploration.pending).toBeNull();
    });

    it("declining leaves it undiscovered", () => {
        const s = inviteState();
        const { sect } = currentSectInvite(s)!;
        const out = answerSectInvite(s, false)!;
        expect(out.state.player.sects.known).not.toContain(sect.id);
        expect(out.state.player.exploration.pending).toBeNull();
    });
});

describe("exploration finds places", () => {
    it("sometimes comes across a hidden place", () => {
        const base = createInitialState(0, rollCharacter(createRng(7)));
        let found = false;
        for (let seed = 1; seed <= 500 && !found; seed++) {
            const state = {
                ...base,
                player: { ...base.player, exploration: { ...base.player.exploration, seed } },
            };
            const out = explore(state, 10 ** 9, 1);
            found = !!out && placesOf(out.state).found.length === 1;
        }
        expect(found).toBe(true);
    });
});