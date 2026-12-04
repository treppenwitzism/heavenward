import { del, get, set } from "idb-keyval";
import { CONFIG } from "./config";
import { SAVE_VERSION } from "./state";
import type { GameState, PlayerState } from "./types";

const SAVE_KEY = "idle-cultivation-save";

type LegacySave = {
  meta: GameState["meta"];
  player: Pick<PlayerState, "realmIndex" | "stageIndex" | "qi" | "lifetimeQi"> &
    Partial<PlayerState>;
};

export async function loadGame(): Promise<GameState | null> {
  try {
    const saved = await get<LegacySave>(SAVE_KEY);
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

function migrate(saved: LegacySave | undefined): GameState | null {
  if (!saved || saved.meta.saveVersion > SAVE_VERSION) return null;
  return {
    meta: { ...saved.meta, saveVersion: SAVE_VERSION },
    player: {
      ...saved.player,
      breakthroughs: saved.player.breakthroughs ?? [], // added in v2
      spirit: saved.player.spirit ?? CONFIG.spiritMax, // added in v3
      temperingSeconds: saved.player.temperingSeconds ?? 0, // added in v3
    },
  };
}