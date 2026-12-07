import { ELEMENT_IDS } from "./definitions/innate";
import { ITEMS, SPIRIT_HERB, SPIRIT_STONE, essenceId } from "./definitions/items";
import type { GameState } from "./types";

export interface ItemAmount {
    id: string;
    amount: number;
}

export function itemCount(state: GameState, id: string): number {
    return state.player.inventory[id] ?? 0;
}

export function addItems(state: GameState, items: ItemAmount[]): GameState {
    const inventory = { ...state.player.inventory };
    for (const { id, amount } of items) {
        inventory[id] = (inventory[id] ?? 0) + amount;
    }
    return { ...state, player: { ...state.player, inventory } };
}

export function spendItems(state: GameState, costs: ItemAmount[]): GameState | null {
    const needed: Record<string, number> = {};
    for (const { id, amount } of costs) needed[id] = (needed[id] ?? 0) + amount;

    for (const [id, amount] of Object.entries(needed)) {
        if (itemCount(state, id) < amount) return null;
    }

    const inventory = { ...state.player.inventory };
    for (const [id, amount] of Object.entries(needed)) {
        const left = inventory[id] - amount;
        if (left > 0) inventory[id] = left;
        else delete inventory[id];
    }
    return { ...state, player: { ...state.player, inventory } };
}

export function grantStarterKit(state: GameState): GameState {
    return addItems(state, [
        { id: SPIRIT_STONE, amount: 500 },
        { id: SPIRIT_HERB, amount: 20 },
        ...ELEMENT_IDS.map((element) => ({ id: essenceId(element), amount: 5 })),
        { id: "qi_pill", amount: 5 },
        { id: "calming_incense", amount: 5 },
        { id: "mending_pill", amount: 5 },
        ...ITEMS.filter((item) => item.equip).map((item) => ({ id: item.id, amount: 1 })),
    ]);
}