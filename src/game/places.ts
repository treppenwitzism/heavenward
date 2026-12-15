import { CONFIG } from "./config";
import { BOSS_REGION } from "./definitions/map";
import { PLACES, VILLAGE_GOODS, placeDef, type PlaceDef } from "./definitions/places";
import { SPIRIT_STONE } from "./definitions/items";
import { BOSS_RAIDS, bossRaidDef } from "./definitions/raids";
import { REALMS } from "./definitions/realms";
import { regionName } from "./definitions/sects";
import { addItems, itemCount, spendItems } from "./inventory";
import { unlockRaid } from "./raids";
import { createRng } from "./rng";
import type { GameState, PlacesState } from "./types";

export function placesOf(state: GameState): PlacesState {
    return state.player.places ?? { found: [], readyAt: {}, lastRumour: null };
}

export function isPlaceKnown(state: GameState, def: PlaceDef): boolean {
    return def.startsKnown || placesOf(state).found.includes(def.id);
}

export function hiddenPlaces(state: GameState): PlaceDef[] {
    return PLACES.filter((p) => !isPlaceKnown(state, p));
}

export function discoverPlace(state: GameState, id: string): GameState {
    const places = placesOf(state);
    if (places.found.includes(id)) return state;
    return {
        ...state,
        player: { ...state.player, places: { ...places, found: [...places.found, id] } },
    };
}

// ---- Village trade ----
export function villageBlockedReason(state: GameState, index: number): string | null {
    const entry = VILLAGE_GOODS[index];
    if (!entry) return "Unknown item.";
    if (itemCount(state, SPIRIT_STONE) < entry.price) return "Not enough spirit stones.";
    return null;
}

export function buyAtVillage(state: GameState, index: number): GameState | null {
    if (villageBlockedReason(state, index) !== null) return null;
    const entry = VILLAGE_GOODS[index];
    const paid = spendItems(state, [{ id: SPIRIT_STONE, amount: entry.price }]);
    return paid ? addItems(paid, [{ id: entry.itemId, amount: entry.amount }]) : null;
}

// ---- Rumours ----
interface Secret {
    kind: "place" | "boss";
    id: string;
}

function secrets(state: GameState): Secret[] {
    const { unlocked, cleared } = state.player.raids;
    return [
        ...hiddenPlaces(state).map((p) => ({ kind: "place" as const, id: p.id })),
        ...BOSS_RAIDS.filter((b) => !unlocked.includes(b.id) && !cleared.includes(b.id)).map((b) => ({
            kind: "boss" as const,
            id: b.id,
        })),
    ];
}

export function rumourCost(state: GameState): number {
    return Math.max(1, Math.round(CONFIG.rumourStones * CONFIG.raidRewardRealmMultiplier ** state.player.realmIndex));
}

export function rumourBlockedReason(state: GameState): string | null {
    if (secrets(state).length === 0) return "The villagers have nothing new to tell.";
    if (itemCount(state, SPIRIT_STONE) < rumourCost(state)) return "Not enough spirit stones.";
    return null;
}

export function buyRumour(state: GameState, seed: number): GameState | null {
    if (rumourBlockedReason(state) !== null) return null;
    const list = secrets(state);
    const pick = list[Math.floor(createRng(seed)() * list.length)];
    const paid = spendItems(state, [{ id: SPIRIT_STONE, amount: rumourCost(state) }]);
    if (!paid) return null;

    let next: GameState;
    let text: string;
    if (pick.kind === "place") {
        const def = placeDef(pick.id);
        next = discoverPlace(paid, pick.id);
        text = `You hear of ${def.name} in the ${regionName(def.region)}. It is now marked on your map.`;
    } else {
        const boss = bossRaidDef(pick.id);
        next = unlockRaid(paid, pick.id) ?? paid;
        text = `You hear that ${boss.name} lurks in the ${regionName(BOSS_REGION[pick.id])}. Its lair is now marked.`;
    }
    const places = { ...placesOf(next), lastRumour: text };
    return { ...next, player: { ...next.player, places } };
}

// ---- Bounty board ----
export function bountyAmount(bossId: string): number {
    const required = Math.max(0, REALMS.findIndex((r) => r.id === bossRaidDef(bossId).minRealmId));
    return Math.round(CONFIG.bountyStones * CONFIG.raidRewardRealmMultiplier ** required);
}

export function boardTargets(state: GameState): string[] {
    const { unlocked, bounties } = state.player.raids;
    return unlocked.filter((id) => !bounties[id]);
}

export function boardBlockedReason(state: GameState): string | null {
    return boardTargets(state).length === 0 ? "No new bounties to post." : null;
}

export function postBounties(state: GameState): GameState | null {
    const targets = boardTargets(state);
    if (targets.length === 0) return null;
    const bounties = { ...state.player.raids.bounties };
    for (const id of targets) bounties[id] = [{ id: SPIRIT_STONE, amount: bountyAmount(id) }];
    return { ...state, player: { ...state.player, raids: { ...state.player.raids, bounties } } };
}