import type {
    ElementId,
    RootBoneTierId,
    RootGradeId,
    WeaponId,
} from "./definitions/innate";

import type { EquipSlot } from "./definitions/items";
import type { BattleState } from "./combat";
import type { PhysiqueId } from "./definitions/physique";

export interface SpiritualRoot {
    gradeId: RootGradeId;
    elements: ElementId[]; // elements[0] is the primary element
}

export interface RootBone {
    tierId: RootBoneTierId;
    weapon: WeaponId;
}

export interface Character {
    root: SpiritualRoot;
    rootBone: RootBone;
}

export interface BreakthroughRecord {
    fromRealmId: string;
    foundation: number;
    rewardMultiplier: number;
    at: number;
}

export interface TechniqueState {
    learned: string[];
    equipped: string | null;
    learningId: string | null;
    progress: Record<string, number>;
    ranks: Record<string, number>;      // rank per technique; missing = rank 1
}

export interface ExternalTechniqueState {
    learned: string[];
    equipped: string[];
    learningId: string | null;
    progress: Record<string, number>;
    tiers?: Record<string, number>;
    uses?: Record<string, number>;
    upgradingId?: string | null;
    upgradeProgress?: Record<string, number>;
}

export interface ActiveEffect {
    id: string;
    remainingSeconds: number;
}

export interface RaidState {
    unlocked: string[];
    cleared: string[];
    offerSeed: number;
    bounties: Record<string, { id: string; amount: number }[]>;
}

export interface PlayerState {
    realmIndex: number;
    stageIndex: number;
    qi: number;
    lifetimeQi: number;
    breakthroughs: BreakthroughRecord[];
    spirit: number;
    temperingSeconds: number;
    root: SpiritualRoot;
    rootBone: RootBone;
    elementalMastery: Record<ElementId, number>;
    techniques: TechniqueState;
    inventory: Record<string, number>;   // itemId -> quantity
    external: ExternalTechniqueState;
    equipment: Record<EquipSlot, string | null>;
    effects: ActiveEffect[];
    raids: RaidState;
    exploration: ExplorationState;
    sects: SectsState;
    battle: BattleState | null;
    inheritance?: InheritanceState;
    position?: MapPosition;
    travel?: TravelState;
    places?: PlacesState;
    rest?: { at: string } | null;
    physique?: PhysiqueState;
    parley?: ParleyState;
}

export interface MetaState {
    saveVersion: number;
    lastSimulatedAt: number; // (Date.now())
    awakened: boolean;
}

export interface GameState {
    player: PlayerState;
    meta: MetaState;
}

export type PendingEncounter =
    | { kind: "npc"; bossId: string }
    | { kind: "sect"; sectId: string };

export interface SectTask {
    id: string;
    kind: "deliver" | "hunt" | "patrol" | "boss";
    target: number;
    progress: number;
    itemId?: string;
    bossId?: string;
    accepted: boolean;
    reward: number;
    claimed: boolean;
}

export interface SectMembership {
    sectId: string;
    points: number;
    earned: number;
    tasks: SectTask[];
    tasksRefreshedAt: number;
}

export interface SectsState {
    known: string[];
    membership: SectMembership | null;
    spar?: SparState;
    abodeSectId?: string | null;
    eliminated?: string[];
    notoriety?: number;
    ruins?: Record<string, string>;
}

export interface ExplorationState {
    seed: number;
    readyAt: number;
    pending: PendingEncounter | null;
    meetings: Record<string, number>;
}

export interface InheritanceState {
    found: string[];
    cleared: string[];
    bonuses: { qiRate: number; qinggong: number };
    studies?: Record<string, StudyRecord>;
}

export interface MapPosition {
    region: string;
    x: number;
    y: number;
    at: string | null;
}

export interface TravelState {
    region: string;
    from: { x: number; y: number };
    to: { x: number; y: number };
    toId: string | null;
    startedAt: number;
    arrivesAt: number;
}

export interface SparState {
    wins: Record<string, number[]>;
    readyAt: Record<string, number>;
}

export interface PlacesState {
    found: string[];
    readyAt: Record<string, number>;
    lastRumour: string | null;
    results?: Record<string, string>;
}

export interface PhysiqueState {
    id: PhysiqueId;
    comprehension: number;
}

export interface Character {
    root: SpiritualRoot;
    rootBone: RootBone;
    physique?: PhysiqueState;
}

export interface ParleyState {
    readyAt: Record<string, number>;
    notes: Record<string, string>;
    gifted: string[];
}

export interface StudyRecord {
    readyAt: number;
    tier: 0 | 1 | 2;
}