import { CONFIG } from "./config";
import {
    BOSS_RAIDS,
    RAID_TIERS,
    bossRaidDef,
    type BossNpc,
    type BossRaidDef,
    type NpcMeeting,
} from "./definitions/raids";
import { addInjury } from "./effects";
import { addItems } from "./inventory";
import {
    generateOffer,
    offerEnemy,
    rollDrops,
    runRounds,
    unlockRaid,
    type RaidReport,
} from "./raids";
import { createRng, type Rng } from "./rng";
import { cultivationRate } from "./simulate";
import type { ExplorationState, GameState } from "./types"
import { REGIONS, SECTS, regionName, sectDef, type SectDef, type SectEnvoy } from "./definitions/sects";
import { discoverSects, undiscoveredSects } from "./sects";

type Reward = { id: string; amount: number };

export type ExploreEventKind =
    | "enemy"
    | "resource"
    | "treasure"
    | "epiphany"
    | "inheritance"
    | "quiet"
    | "npc"
    | "sect"
    | "discovery";

const EVENT_TABLE: { kind: Exclude<ExploreEventKind, "npc">; weight: number }[] = [
    { kind: "enemy", weight: 35 },
    { kind: "resource", weight: 25 },
    { kind: "treasure", weight: 12 },
    { kind: "epiphany", weight: 15 },
    { kind: "inheritance", weight: 3 },
    { kind: "quiet", weight: 10 },
];

const QUIET_LINES = [
    "You wander for a while and find nothing but wind and birdsong.",
    "The path is empty. You use the time to steady your breathing.",
    "A quiet stretch of road. Nothing happens, and that is fine.",
];

export interface ExploreReport {
    kind: ExploreEventKind;
    title: string;
    text: string;
    rewards: Reward[];
    fight: RaidReport | null;
}

export interface ExploreOutcome {
    state: GameState;
    report: ExploreReport;
}

export function emptyExplorationState(seed: number): ExplorationState {
    return { seed: seed | 0, readyAt: 0, pending: null, meetings: {} };
}

export function exploreBlockedReason(state: GameState, now: number): string | null {
    const { exploration } = state.player;
    if (exploration.pending) return "Someone is waiting for your answer.";
    if (now < exploration.readyAt) {
        return `You are catching your breath (${Math.ceil((exploration.readyAt - now) / 1000)}s).`;
    }
    return null;
}

function pickEvent(rng: Rng): Exclude<ExploreEventKind, "npc"> {
    const total = EVENT_TABLE.reduce((sum, e) => sum + e.weight, 0);
    let roll = rng() * total;
    for (const e of EVENT_TABLE) {
        roll -= e.weight;
        if (roll < 0) return e.kind;
    }
    return "quiet";
}

const between = (rng: Rng, min: number, max: number) =>
    min + Math.floor(rng() * (max - min + 1));

const makeReport = (
    kind: ExploreEventKind,
    title: string,
    text: string,
    rewards: Reward[] = [],
    fight: RaidReport | null = null,
): ExploreReport => ({ kind, title, text, rewards, fight });

export function explore(state: GameState, now: number, nextSeed: number): ExploreOutcome | null {
    if (exploreBlockedReason(state, now) !== null) return null;

    const { exploration, realmIndex, raids, root } = state.player;
    const rng = createRng(exploration.seed);
    const scale = CONFIG.raidRewardRealmMultiplier ** realmIndex;

    const settle = (s: GameState): GameState => ({
        ...s,
        player: {
            ...s.player,
            exploration: {
                ...s.player.exploration,
                seed: nextSeed | 0,
                readyAt: now + CONFIG.exploreCooldownSeconds * 1000,
            },
        },
    });
    const withRewards = (rewards: Reward[]) => settle(addItems(state, rewards));

    const strangers = BOSS_RAIDS.filter(
        (b) => b.npc && !raids.unlocked.includes(b.id) && !raids.cleared.includes(b.id),
    );
    if (strangers.length > 0 && rng() < CONFIG.npcEncounterChance) {
        const boss = strangers[Math.floor(rng() * strangers.length)];
        const next = settle(state);
        return {
            state: {
                ...next,
                player: {
                    ...next.player,
                    exploration: { ...next.player.exploration, pending: { kind: "npc", bossId: boss.id } },
                },
            },
            report: makeReport("npc", "A stranger approaches", `${boss.npc!.name} flags you down.`),
        };
    }

    const invitable = undiscoveredSects(state).filter((s) => s.envoy);
    if (invitable.length > 0 && rng() < CONFIG.sectInviteChance) {
        const sect = invitable[Math.floor(rng() * invitable.length)];
        const next = settle(state);
        return {
            state: {
                ...next,
                player: {
                    ...next.player,
                    exploration: { ...next.player.exploration, pending: { kind: "sect", sectId: sect.id } },
                },
            },
            report: makeReport("sect", "A sect member approaches", `${sect.envoy!.name} of the ${sect.name} wants a word.`),
        };
    }

    const hidden = undiscoveredSects(state);
    if (hidden.length > 0 && rng() < CONFIG.sectDiscoveryChance) {
        const sect = hidden[Math.floor(rng() * hidden.length)];
        return {
            state: settle(discoverSects(state, [sect.id])),
            report: makeReport(
                "discovery",
                "A sect discovered",
                `You find your way to the ${sect.name} in the ${regionName(sect.region)}. You can now consider joining.`,
            ),
        };
    }

    switch (pickEvent(rng)) {
        case "enemy": {
            const tierIndex = rng() < 0.6 ? 0 : 1;
            const tier = RAID_TIERS[tierIndex];
            const foe = offerEnemy(state, generateOffer(exploration.seed, tier, tierIndex));
            const outcome = runRounds(state, [{ label: foe.name, enemy: foe }], rng);
            const victory = outcome.result === "victory";
            const rewards = victory ? rollDrops(state, tier, foe, rng) : [];
            let next = rewards.length > 0 ? addItems(state, rewards) : state;
            if (outcome.injury) next = addInjury(next, outcome.injury);
            let mapText = "";
            if (victory && rng() < CONFIG.mapDropChance) {
                const regions = REGIONS.filter((r) => undiscoveredSects(state).some((s) => s.region === r.id));
                if (regions.length > 0) {
                    const region = regions[Math.floor(rng() * regions.length)];
                    next = discoverSects(next, SECTS.filter((s) => s.region === region.id).map((s) => s.id));
                    mapText = `The fallen enemy carried a map of the ${region.name}. Every sect there is now marked.`;
                }
            }

            const fight: RaidReport = {
                title: `Ambush: ${foe.name}`,
                kind: "generated",
                result: outcome.result,
                roundsCleared: outcome.roundsCleared,
                totalRounds: 1,
                events: outcome.events,
                seed: exploration.seed,
                rewards,
                injury: outcome.injury,
                intro: null,
                ending: null,
            };
            return {
                state: settle(next),
                report: makeReport("enemy", "An ambush!", mapText, rewards, fight),
            };
        }
        case "resource": {
            const element = root.elements[Math.floor(rng() * root.elements.length)];
            const rewards: Reward[] = [{ id: "spirit_stone", amount: between(rng, 5, 15) * scale }];
            if (element) rewards.push({ id: `essence_${element}`, amount: between(rng, 1, 3) });
            return {
                state: withRewards(rewards),
                report: makeReport("resource", "Gathered resources", "You find materials worth taking.", rewards),
            };
        }
        case "treasure": {
            const rewards: Reward[] = [{ id: "spirit_stone", amount: between(rng, 30, 60) * scale }];
            if (rng() < 0.25) rewards.push({ id: "qi_pill", amount: 1 });
            return {
                state: withRewards(rewards),
                report: makeReport("treasure", "Hidden treasure", "You uncover a small cache.", rewards),
            };
        }
        case "epiphany": {
            const gain = Math.floor(cultivationRate(state) * 60 * CONFIG.epiphanyMinutes);
            const next = settle({
                ...state,
                player: {
                    ...state.player,
                    qi: state.player.qi + gain,
                    lifetimeQi: state.player.lifetimeQi + gain,
                },
            });
            return {
                state: next,
                report: makeReport(
                    "epiphany",
                    "A flash of insight",
                    `Understanding settles over you. You gain ${gain.toLocaleString()} Qi.`,
                ),
            };
        }
        case "inheritance": {
            const rewards: Reward[] = [
                { id: "ancient_relic_shard", amount: 1 },
                { id: "spirit_stone", amount: 150 * scale },
            ];
            return {
                state: withRewards(rewards),
                report: makeReport(
                    "inheritance",
                    "A fragment of an inheritance",
                    "PLACEHOLDER: You find the remains of a master's legacy.",
                    rewards,
                ),
            };
        }
        default:
            return {
                state: settle(state),
                report: makeReport("quiet", "A quiet road", QUIET_LINES[Math.floor(rng() * QUIET_LINES.length)]),
            };
    }
}

export interface NpcEncounter {
    boss: BossRaidDef;
    npc: BossNpc;
    meeting: NpcMeeting;
}

export function currentEncounter(state: GameState): NpcEncounter | null {
    const { pending, meetings } = state.player.exploration;
    if (!pending || pending.kind !== "npc") return null;
    const boss = bossRaidDef(pending.bossId);
    if (!boss.npc) return null;
    const met = meetings[boss.id] ?? 0;
    const meeting = boss.npc.meetings[Math.min(met, boss.npc.meetings.length - 1)];
    return { boss, npc: boss.npc, meeting };
}

export function answerNpc(state: GameState, accept: boolean): ExploreOutcome | null {
    const encounter = currentEncounter(state);
    if (!encounter) return null;
    const { boss, npc, meeting } = encounter;

    const unlocked = accept ? (unlockRaid(state, boss.id) ?? state) : state;
    const { player } = unlocked;
    const next: GameState = {
        ...unlocked,
        player: {
            ...player,
            raids: accept
                ? { ...player.raids, bounties: { ...player.raids.bounties, [boss.id]: meeting.bounty } }
                : player.raids,
            exploration: {
                ...player.exploration,
                pending: null,
                meetings: {
                    ...player.exploration.meetings,
                    [boss.id]: (player.exploration.meetings[boss.id] ?? 0) + 1,
                },
            },
        },
    };
    return {
        state: next,
        report: makeReport("npc", npc.name, accept ? meeting.acceptReply : meeting.declineReply),
    };
}

// ---- Sect invitations ----
export function currentSectInvite(state: GameState): { sect: SectDef; envoy: SectEnvoy } | null {
    const pending = state.player.exploration.pending;
    if (!pending || pending.kind !== "sect") return null;
    const sect = sectDef(pending.sectId);
    return sect.envoy ? { sect, envoy: sect.envoy } : null;
}

export function answerSectInvite(state: GameState, accept: boolean): ExploreOutcome | null {
    const invite = currentSectInvite(state);
    if (!invite) return null;
    const base = accept ? discoverSects(state, [invite.sect.id]) : state;
    const next: GameState = {
        ...base,
        player: { ...base.player, exploration: { ...base.player.exploration, pending: null } },
    };
    return {
        state: next,
        report: makeReport("sect", invite.envoy.name, accept ? invite.envoy.acceptReply : invite.envoy.declineReply),
    };
}