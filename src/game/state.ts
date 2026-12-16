import { CONFIG } from "./config";
import { startingMastery } from "./character";
import type { Character, GameState } from "./types";
import { emptyTechniqueState } from "./techniques";
import { emptyEquipment } from "./equipment";
import { emptyExternalState } from "./externalTechniques";
import { emptyRaidState } from "./raids";
import { emptyExplorationState } from "./exploration";
import { emptySectsState } from "./sects";
import { DEFAULT_PHYSIQUE } from "./physique";

export const SAVE_VERSION = 11;

export function createInitialState(now: number, character: Character): GameState {
    return {
        player: {
            realmIndex: 0,
            stageIndex: 0,
            qi: 0,
            lifetimeQi: 0,
            breakthroughs: [],
            spirit: CONFIG.spiritMax,
            temperingSeconds: 0,
            root: character.root,
            rootBone: character.rootBone,
            physique: character.physique ?? DEFAULT_PHYSIQUE,
            elementalMastery: startingMastery(character.root),
            techniques: emptyTechniqueState(),
            inventory: {},
            external: emptyExternalState(),
            equipment: emptyEquipment(),
            effects: [],
            raids: emptyRaidState(now),
            exploration: emptyExplorationState(now),
            sects: emptySectsState(),
            battle: null,
        },
        meta: { saveVersion: SAVE_VERSION, lastSimulatedAt: now, awakened: false },
    };
}