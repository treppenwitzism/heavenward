import { startBattle } from "./combat";
import { CONFIG } from "./config";
import { ELEMENTS } from "./definitions/innate";
import { SPIRIT_STONE } from "./definitions/items";
import { bossRaidDef } from "./definitions/raids";
import { REALMS } from "./definitions/realms";
import { addItems, itemCount, spendItems } from "./inventory";
import { comprehensionOf } from "./physique";
import { powerLevel } from "./power";
import { raidBlockedReason } from "./raids";
import { createRng } from "./rng";
import { isAt } from "./travel";
import type { GameState, ParleyState } from "./types";

export function parleyOf(state: GameState): ParleyState {
    return state.player.parley ?? { readyAt: {}, notes: {}, gifted: [] };
}

function bossFoe(bossId: string) {
    const rounds = bossRaidDef(bossId).rounds;
    return rounds[rounds.length - 1].enemy;
}

export function bossRealm(bossId: string): number {
    return Math.max(0, REALMS.findIndex((r) => r.id === bossRaidDef(bossId).minRealmId));
}

export function strengthRatio(state: GameState, bossId: string): number {
    return bossFoe(bossId).power / Math.max(1, powerLevel(state).total);
}

export function parleyChance(state: GameState, bossId: string): number {
    const { spirit } = state.player;
    const score = Math.max(comprehensionOf(state.player), spirit * CONFIG.parleySpiritWeight);
    const outmatched = Math.min(2, Math.max(0, strengthRatio(state, bossId) - 1));
    const chance =
        CONFIG.parleyBase + (CONFIG.parleyScale * score) / 100 - CONFIG.parleyStrengthPenalty * outmatched;
    return Math.min(CONFIG.parleyMaxChance, Math.max(CONFIG.parleyMinChance, chance));
}

export function bossHint(state: GameState, bossId: string): string {
    const foe = bossFoe(bossId);
    const ratio = strengthRatio(state, bossId);
    const strength =
        ratio < 0.6 ? "far weaker than you"
            : ratio < 0.9 ? "weaker than you"
                : ratio < 1.2 ? "about your equal"
                    : ratio < 2 ? "stronger than you"
                        : "far beyond you";
    const element = foe.element ? ` and favours ${ELEMENTS[foe.element].name}` : "";
    return `${foe.name} is ${strength} as things stand${element}.`;
}

export function parleyBlockedReason(state: GameState, bossId: string): string | null {
    if (state.player.battle) return "Not during a fight.";
    if (!isAt(state.player, `boss:${bossId}`)) return "You are not here.";
    const blocked = raidBlockedReason(state, { kind: "boss", id: bossId });
    if (blocked) return blocked;
    const ready = parleyOf(state).readyAt[bossId] ?? 0;
    const now = state.meta.lastSimulatedAt;
    if (now < ready) return `They will not talk again yet (${Math.ceil((ready - now) / 1000)}s).`;
    return null;
}

export function bribeCost(bossId: string): number {
    return Math.max(1, Math.round(CONFIG.bribeStones * CONFIG.raidRewardRealmMultiplier ** bossRealm(bossId)));
}

export function bribeBlockedReason(state: GameState, bossId: string): string | null {
    const blocked = parleyBlockedReason(state, bossId);
    if (blocked) return blocked;
    if (bossRaidDef(bossId).noBribe) return "This one cannot be bought.";
    if (itemCount(state, SPIRIT_STONE) < bribeCost(bossId)) {
        return `A bribe costs ${bribeCost(bossId)} spirit stones.`;
    }
    return null;
}

function withParley(state: GameState, parley: ParleyState): GameState {
    return { ...state, player: { ...state.player, parley } };
}

export function attemptParley(state: GameState, bossId: string, seed: number): GameState | null {
    if (parleyBlockedReason(state, bossId) !== null) return null;

    const boss = bossRaidDef(bossId);
    const parley = parleyOf(state);
    const readyAt = {
        ...parley.readyAt,
        [bossId]: state.meta.lastSimulatedAt + CONFIG.parleyCooldownSeconds * 1000,
    };

    if (createRng(seed)() < parleyChance(state, bossId)) {
        let next = state;
        let text = `The talks go well. ${boss.name} lets you leave in peace.`;
        const first = !parley.gifted.includes(bossId);
        if (first) {
            const gift = Math.max(
                1,
                Math.round(CONFIG.parleyGiftStones * CONFIG.raidRewardRealmMultiplier ** bossRealm(bossId)),
            );
            next = addItems(next, [{ id: SPIRIT_STONE, amount: gift }]);
            text += ` They press ${gift} spirit stones on you as a gesture of goodwill.`;
        }
        text += ` ${bossHint(state, bossId)}`;
        return withParley(next, {
            readyAt,
            notes: { ...parley.notes, [bossId]: text },
            gifted: first ? [...parley.gifted, bossId] : parley.gifted,
        });
    }

    const failed = withParley(state, {
        ...parley,
        readyAt,
        notes: { ...parley.notes, [bossId]: `The talks broke down. ${boss.name} attacks!` },
    });
    return startBattle(failed, { kind: "boss", id: bossId }, seed) ?? failed;
}

export function attemptBribe(state: GameState, bossId: string): GameState | null {
    if (bribeBlockedReason(state, bossId) !== null) return null;

    const boss = bossRaidDef(bossId);
    const paid = spendItems(state, [{ id: SPIRIT_STONE, amount: bribeCost(bossId) }]);
    if (!paid) return null;

    const parley = parleyOf(paid);
    return withParley(paid, {
        ...parley,
        readyAt: {
            ...parley.readyAt,
            [bossId]: state.meta.lastSimulatedAt + CONFIG.parleyCooldownSeconds * 1000,
        },
        notes: {
            ...parley.notes,
            [bossId]: `You pay ${bribeCost(bossId)} spirit stones and ${boss.name}'s people look the other way. ${bossHint(state, bossId)}`,
        },
    });
}