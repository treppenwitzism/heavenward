import { CONFIG } from "./config";
import { externalTechniqueDef } from "./definitions/externalTechniques";
import { ITEMS, SPIRIT_STONE } from "./definitions/items";
import type { RaidEnemy, RaidRound } from "./definitions/raids";
import { REALMS } from "./definitions/realms";
import { SECT_RANKS, sectDef } from "./definitions/sects";
import type { ItemAmount } from "./inventory";
import { realmPower } from "./power";
import type { Rng } from "./rng";
import { memberRank, sectLockedReason } from "./sects";
import type { GameState, SparState } from "./types";

export interface SparTarget {
    sectId: string;
    rank: number; // 0 outer, 1 inner, 2 core, 3 elder
}

export type SparOutcome = "victory" | "defeat" | "stalemate" | "fled";

const MOVES: string[][] = [
    ["Palm Strike", "Rising Fist"],
    ["Sect Blade Form", "Cloud Step Slash"],
    ["Heavenly Palm", "Sect Secret Art"],
    ["Elder's Seal", "Mountain-Splitting Strike"],
];

const keyOf = (sectId: string, rank: number) => `${sectId}:${rank}`;

export function sparOf(state: GameState): SparState {
    return state.player.sects.spar ?? { wins: {}, readyAt: {} };
}

export function sparWins(state: GameState, sectId: string, rank: number): number {
    return sparOf(state).wins[sectId]?.[rank] ?? 0;
}

export function sparEnemy(sectId: string, rank: number): RaidEnemy {
    const sect = sectDef(sectId);
    return {
        name: SECT_RANKS[rank].name,
        title: sect.name,
        power: realmPower(sect.realmIndex, 0) * CONFIG.sparRatios[rank],
        element: null,
        moves: MOVES[rank],
    };
}

export function sparFight(target: SparTarget): { title: string; rounds: RaidRound[] } {
    const enemy = sparEnemy(target.sectId, target.rank);
    return {
        title: `Spar: ${enemy.name} of ${enemy.title}`,
        rounds: [{ label: enemy.name, enemy }],
    };
}

export function sparBlockedReason(state: GameState, sectId: string, rank: number): string | null {
    const locked = sectLockedReason(state, sectId);
    if (locked) return locked;
    if (!state.player.sects.known.includes(sectId)) return "You haven't discovered this sect.";
    if (rank < 0 || rank >= SECT_RANKS.length) return "No such opponent.";

    const membership = state.player.sects.membership;
    if (membership?.sectId === sectId) {
        if (rank > memberRank(state) + 1) return "Beyond your reach for now.";
    } else if (rank > 0 && sparWins(state, sectId, rank - 1) < 1) {
        return `Defeat a ${SECT_RANKS[rank - 1].name} first.`;
    }

    const ready = sparOf(state).readyAt[keyOf(sectId, rank)] ?? 0;
    const now = state.meta.lastSimulatedAt;
    if (now < ready) return `Rest first (${Math.ceil((ready - now) / 1000)}s).`;
    return null;
}

export function sparLoot(
    state: GameState,
    target: SparTarget,
    rng: Rng,
): { items: ItemAmount[]; artId: string | null } {
    const sect = sectDef(target.sectId);
    const scale = CONFIG.raidRewardRealmMultiplier ** sect.realmIndex;
    const items: ItemAmount[] = [
        { id: SPIRIT_STONE, amount: Math.max(1, Math.round(CONFIG.sparStones * (target.rank + 1) * scale)) },
    ];
    let artId: string | null = null;

    if (target.rank === SECT_RANKS.length - 1 && rng() < CONFIG.sparElderDropChance) {
        const arts = (sect.elderArts ?? []).filter((id) => !state.player.external.learned.includes(id));
        const gear = ITEMS.filter(
            (item) =>
                item.equip && REALMS.findIndex((r) => r.id === item.equip?.minRealmId) <= sect.realmIndex,
        );
        if (arts.length > 0 && (gear.length === 0 || rng() < 0.5)) {
            artId = arts[Math.floor(rng() * arts.length)];
        } else if (gear.length > 0) {
            items.push({ id: gear[Math.floor(rng() * gear.length)].id, amount: 1 });
        }
    }
    return { items, artId };
}

export function settleSpar(
    state: GameState,
    target: SparTarget,
    outcome: SparOutcome,
    artId: string | null,
): { state: GameState; note: string | null } {
    const spar = sparOf(state);
    const wins = { ...spar.wins };
    if (outcome === "victory") {
        const row = [...(wins[target.sectId] ?? SECT_RANKS.map(() => 0))];
        row[target.rank] = (row[target.rank] ?? 0) + 1;
        wins[target.sectId] = row;
    }
    const readyAt = {
        ...spar.readyAt,
        [keyOf(target.sectId, target.rank)]: state.meta.lastSimulatedAt + CONFIG.sparCooldownSeconds * 1000,
    };

    let sects = { ...state.player.sects, spar: { wins, readyAt } };
    let external = state.player.external;
    const notes: string[] = [];

    if (outcome === "victory") {
        const membership = sects.membership;
        if (membership?.sectId === target.sectId) {
            const gain = CONFIG.sparContribution * (target.rank + 1);
            sects = {
                ...sects,
                membership: { ...membership, points: membership.points + gain, earned: membership.earned + gain },
            };
            notes.push(`You earn ${gain} contribution.`);
        }
        if (artId && !external.learned.includes(artId)) {
            external = { ...external, learned: [...external.learned, artId] };
            notes.push(`The Elder teaches you ${externalTechniqueDef(artId).name}.`);
        }
    }

    return {
        state: { ...state, player: { ...state.player, sects, external } },
        note: notes.length > 0 ? notes.join(" ") : null,
    };
}