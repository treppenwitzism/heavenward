import { CONFIG } from "./config";
import { externalTechniqueDef } from "./definitions/externalTechniques";
import { EQUIP_SLOTS, itemDef } from "./definitions/items";
import { effectPowerMultiplier } from "./effects";
import { externalPowerContribution } from "./externalTechniques";
import type { GameState, PlayerState } from "./types";

export interface PowerBreakdown {
  base: number;         
  techniqueBonus: number; 
  equipmentBonus: number; 
  condition: number;   
  total: number;
}

export function realmPower(realmIndex: number, stageIndex: number): number {
  return (
    CONFIG.realmPowerBase *
    CONFIG.realmPowerMultiplier ** realmIndex *
    (1 + CONFIG.stagePowerStep * stageIndex)
  );
}

function techniqueBonus(player: PlayerState): number {
  return player.external.equipped.reduce(
    (sum, id) => sum + externalPowerContribution(player, externalTechniqueDef(id)),
    0,
  );
}

function equipmentBonus(player: PlayerState): number {
  return EQUIP_SLOTS.reduce((sum, slot) => {
    const id = player.equipment[slot];
    return sum + (id ? (itemDef(id).equip?.powerBonus ?? 0) : 0);
  }, 0);
}

// Power = Realm Power x (1 + combat arts + equipment) x condition.
export function powerLevel(state: GameState): PowerBreakdown {
  const { realmIndex, stageIndex, effects } = state.player;
  const base = realmPower(realmIndex, stageIndex);
  const techniques = techniqueBonus(state.player);
  const equipment = equipmentBonus(state.player);
  const condition = effectPowerMultiplier(effects);
  return {
    base,
    techniqueBonus: techniques,
    equipmentBonus: equipment,
    condition,
    total: base * (1 + techniques + equipment) * condition,
  };
}