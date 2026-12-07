import { del, get, set } from "idb-keyval";
import { rollCharacter, startingMastery } from "./character";
import { CONFIG } from "./config";
import { SAVE_VERSION } from "./state";
import type { GameState, PlayerState } from "./types";
import { emptyTechniqueState } from "./techniques";
import { emptyEquipment } from "./equipment";
import { emptyExternalState } from "./externalTechniques";
import { emptyRaidState } from "./raids";
import { emptyExplorationState } from "./exploration";
import { emptySectsState } from "./sects";

const SAVE_KEY = "idle-cultivation-save";

type LegacySave = {
    meta: { saveVersion: number; lastSimulatedAt: number; awakened?: boolean };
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

    const rolled = rollCharacter(Math.random);
    const root = saved.player.root ?? rolled.root;

    return {
        meta: {
            ...saved.meta,
            saveVersion: SAVE_VERSION,
            awakened: saved.meta.awakened ?? false, // added in v4
        },
        player: {
            ...saved.player,
            breakthroughs: saved.player.breakthroughs ?? [], // added in v2
            spirit: saved.player.spirit ?? CONFIG.spiritMax, // added in v3
            temperingSeconds: saved.player.temperingSeconds ?? 0, // added in v3
            root, // added in v4
            rootBone: saved.player.rootBone ?? rolled.rootBone, // added in v4
            elementalMastery: saved.player.elementalMastery ?? startingMastery(root), // added in v4
            techniques: { ...emptyTechniqueState(), ...saved.player.techniques }, // v5; ranks added in v6
            inventory: saved.player.inventory ?? {}, // added in v6
            external: { ...emptyExternalState(), ...saved.player.external }, // added in v7
            equipment: { ...emptyEquipment(), ...saved.player.equipment }, // added in v7
            effects: saved.player.effects ?? [], // added in v8
            raids: { ...emptyRaidState(Date.now()), ...saved.player.raids }, // added in v8
            exploration: { ...emptyExplorationState(Date.now()), ...saved.player.exploration }, // added in v9
            sects: { ...emptySectsState(), ...saved.player.sects }, // added in v10
            battle: saved.player.battle ?? null, // added in v11
        },
    };
}