import { del, get, set } from "idb-keyval";
import { SAVE_VERSION } from "./state";
import type { GameState } from "./types";

const SAVE_KEY = "idle-cultivation-save";

export async function loadGame(): Promise<GameState | null> {
    try {
        const saved = await get<GameState>(SAVE_KEY);
        return migrate(saved);
    } catch {
        return null;
    }
}

export async function saveGame(state: GameState): Promise<void> {
    try {
        await set(SAVE_KEY, state);
    } catch (error) {
        console.warn("Could not save game:", error);
    }
}

export async function deleteSave(): Promise<void> {
    await del(SAVE_KEY);
}

function migrate(saved: GameState | undefined): GameState | null {
    if (!saved || saved.meta?.saveVersion !== SAVE_VERSION) return null;
    return saved;
}