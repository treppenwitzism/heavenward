import { del, get, set } from "idb-keyval";
import { SAVE_VERSION } from "./state";
import type { GameState, PlayerState } from "./types";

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

interface SaveV1 {
  meta: { saveVersion: number; lastSimulatedAt: number };
  player: Omit<PlayerState, "breakthroughs">;
}

function migrate(saved: SaveV1 | GameState | undefined): GameState | null {
  if (!saved) return null;
  if (saved.meta.saveVersion === 1) {
    return {
      meta: { ...saved.meta, saveVersion: 2 },
      player: { ...saved.player, breakthroughs: [] },
    };
  }
  return saved.meta.saveVersion === SAVE_VERSION ? (saved as GameState) : null;
}