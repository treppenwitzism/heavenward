import { CONFIG } from "./config";
import type { ElementId } from "./definitions/innate";
import type { EnemyDialogue } from "./definitions/raids";
import type { Rng } from "./rng";

export interface Combatant {
  name: string;
  power: number;
  element: ElementId | null;
  moves: { name: string; element: ElementId | null }[];
  dialogue?: EnemyDialogue;
}

export type BattleEventKind = "round" | "recovery" | "attack" | "dialogue" | "result";

export interface BattleEvent {
  kind: BattleEventKind;
  text: string;
  speaker?: string;
  playerHp: number;
  playerHpMax: number;
  enemyName: string;
  enemyHp: number;
  enemyHpMax: number;
}

export interface BattleResult {
  winner: "player" | "enemy" | "stalemate";
  playerHpLeft: number;
  enemyHpLeft: number;
  enemyHpMax: number;
  turns: number;
  events: BattleEvent[];
}

const OVERCOMES: Partial<Record<ElementId, ElementId>> = {
  wood: "earth",
  earth: "water",
  water: "fire",
  fire: "metal",
  metal: "wood",
};

const THRESHOLDS = [
  { key: "at75", fraction: 0.75 },
  { key: "at50", fraction: 0.5 },
  { key: "at25", fraction: 0.25 },
] as const;

export function elementModifier(attacker: ElementId | null, defender: ElementId | null): number {
  if (!attacker || !defender) return 1;
  if (OVERCOMES[attacker] === defender) return CONFIG.elementAdvantage;
  if (OVERCOMES[defender] === attacker) return CONFIG.elementDisadvantage;
  return 1;
}

export function maxHp(power: number): number {
  return power * CONFIG.battleHpFactor;
}

export function simulateBattle(
  player: Combatant,
  enemy: Combatant,
  rng: Rng,
  playerHpStart: number = maxHp(player.power),
): BattleResult {
  const playerHpMax = maxHp(player.power);
  const enemyHpMax = maxHp(enemy.power);
  let playerHp = playerHpStart;
  let enemyHp = enemyHpMax;
  const events: BattleEvent[] = [];
  let turns = 0;
  let nextThreshold = 0;

  const emit = (kind: BattleEventKind, text: string, speaker?: string) => {
    events.push({
      kind,
      text,
      speaker,
      playerHp: Math.max(0, playerHp),
      playerHpMax,
      enemyName: enemy.name,
      enemyHp: Math.max(0, enemyHp),
      enemyHpMax,
    });
  };
  const say = (line: string | undefined) => {
    if (line) emit("dialogue", line, enemy.name);
  };

  say(enemy.dialogue?.start);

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
    emit("attack", `${attacker.name} uses ${move.name}: ${damage} damage${note}`);
    turns++;

    if (playerActs) {
      while (
        enemyHp > 0 &&
        nextThreshold < THRESHOLDS.length &&
        enemyHp / enemyHpMax <= THRESHOLDS[nextThreshold].fraction
      ) {
        say(enemy.dialogue?.[THRESHOLDS[nextThreshold].key]);
        nextThreshold++;
      }
    }
  }

  playerHp = Math.max(0, playerHp);
  enemyHp = Math.max(0, enemyHp);
  const winner = enemyHp <= 0 ? "player" : playerHp <= 0 ? "enemy" : "stalemate";

  if (winner === "player") say(enemy.dialogue?.defeat);
  emit(
    "result",
    winner === "player"
      ? `${enemy.name} is defeated.`
      : winner === "enemy"
        ? `You are defeated by ${enemy.name}.`
        : "Neither side can break the other. The fight ends in a stalemate.",
  );

  return { winner, playerHpLeft: playerHp, enemyHpLeft: enemyHp, enemyHpMax, turns, events };
}