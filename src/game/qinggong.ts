import { CONFIG } from "./config";
import { ITEMS } from "./definitions/items";
import type { RaidEnemy } from "./definitions/raids";
import { powerLevel } from "./power";
import type { GameState } from "./types";
import { inheritanceOf } from "./inheritance";

function gearBonus(state: GameState): number {
  let sum = 0;
  for (const id of Object.values(state.player.equipment)) {
    if (id) sum += ITEMS.find((i) => i.id === id)?.qinggong ?? 0;
  }
  return sum;
}

export function playerQinggong(state: GameState): number {
  return (
    powerLevel(state).base *
    CONFIG.qinggongFactor *
    (1 + gearBonus(state) + inheritanceOf(state.player).bonuses.qinggong)
  );
}

export const enemyQinggong = (foe: RaidEnemy): number => foe.power * (foe.qinggong ?? 1);

export const playerActsFirst = (player: number, enemy: number): boolean => player >= enemy;

export function fleeChance(player: number, enemy: number): number {
  return Math.min(
    CONFIG.fleeMaxChance,
    Math.max(CONFIG.fleeMinChance, (CONFIG.fleeBaseChance * player) / enemy),
  );
}