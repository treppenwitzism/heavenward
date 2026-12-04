import { CONFIG } from "./config";
import type { ElementId } from "./definitions/innate";
import type { Rng } from "./rng";

export interface Combatant {
  name: string;
  power: number;
  element: ElementId | null;
  moves: { name: string; element: ElementId | null }[]; 
}

export interface BattleResult {
  winner: "player" | "enemy" | "stalemate";
  playerHpLeft: number;
  enemyHpLeft: number;
  enemyHpMax: number;
  turns: number;
  log: string[];
}

const OVERCOMES: Partial<Record<ElementId, ElementId>> = {
  wood: "earth",
  earth: "water",
  water: "fire",
  fire: "metal",
  metal: "wood",
};

export function elementModifier(attacker: ElementId | null, defender: ElementId | null): number {
  if (!attacker || !defender) return 1;
  if (OVERCOMES[attacker] === defender) return CONFIG.elementAdvantage;
  if (OVERCOMES[defender] === attacker) return CONFIG.elementDisadvantage;
  return 1;
}

export function maxHp(power: number): number {
  return power * CONFIG.battleHpFactor;
}

//  Damage = max(1, Attack x element modifier x variance - Defence)
export function simulateBattle(
  player: Combatant,
  enemy: Combatant,
  rng: Rng,
  playerHpStart: number = maxHp(player.power),
): BattleResult {
  const enemyHpMax = maxHp(enemy.power);
  let playerHp = playerHpStart;
  let enemyHp = enemyHpMax;
  const log: string[] = [];
  let turns = 0;

  while (playerHp > 0 && enemyHp > 0 && turns < CONFIG.battleTurnLimit) {
    const playerActs = turns % 2 === 0;
    const attacker = playerActs ? player : enemy;
    const defender = playerActs ? enemy : player;
    const move = attacker.moves[Math.floor(turns / 2) % attacker.moves.length];

    const modifier = elementModifier(move.element, defender.element);
    const variance =
      CONFIG.battleVarianceMin +
      rng() * (CONFIG.battleVarianceMax - CONFIG.battleVarianceMin);
    const raw = attacker.power * CONFIG.battleAttackFactor * modifier * variance;
    const damage = Math.max(1, Math.round(raw - defender.power * CONFIG.battleDefenceFactor));

    if (playerActs) enemyHp -= damage;
    else playerHp -= damage;

    const note = modifier > 1 ? " (element advantage)" : modifier < 1 ? " (resisted)" : "";
    log.push(`${attacker.name} uses ${move.name}: ${damage} damage${note}`);
    turns++;
  }

  playerHp = Math.max(0, playerHp);
  enemyHp = Math.max(0, enemyHp);
  const winner = enemyHp <= 0 ? "player" : playerHp <= 0 ? "enemy" : "stalemate";
  log.push(
    winner === "player"
      ? `${enemy.name} is defeated.`
      : winner === "enemy"
        ? `You are defeated by ${enemy.name}.`
        : "Neither side can break the other. The fight ends in a stalemate.",
  );

  return { winner, playerHpLeft: playerHp, enemyHpLeft: enemyHp, enemyHpMax, turns, log };
}