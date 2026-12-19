import { CONFIG } from "./config";
import { elementModifier, maxHp, type BattleEvent, type BattleEventKind } from "./battle";
import type { InjurySeverity } from "./definitions/effects";
import { externalTechniqueDef } from "./definitions/externalTechniques";
import type { ElementId } from "./definitions/innate";
import { ITEMS } from "./definitions/items";
import type { RaidEnemy, RaidRound } from "./definitions/raids";
import { addInjury } from "./effects";
import { addItems, itemCount, spendItems, type ItemAmount } from "./inventory";
import { playerCombatant, raidBlockedReason, resolveRaid, rollDrops, type RaidTarget } from "./raids";
import { createRng, type Rng } from "./rng";
import { recordSectProgress, discoverSects, undiscoveredSects, eliminateSect } from "./sects";
import type { GameState, RaidState } from "./types";
import { enemyQinggong, fleeChance, playerActsFirst, playerQinggong } from "./qinggong";
import { battleQiPool, battleQiRegen } from "./battleQi";
import { externalPowerContribution, artName, artQiCost, artTier, upgradesOf } from "./externalTechniques";
import { REGIONS, SECTS, sectDef } from "./definitions/sects";
import { grantLegacy, realmPath } from "./inheritance";
import { settleSpar, sparLoot } from "./spar";

export type BattleAction =
  | { kind: "attack" }
  | { kind: "art"; id: string }
  | { kind: "item"; id: string }
  | { kind: "flee" };

export type BattleOutcome = "victory" | "defeat" | "stalemate" | "fled";

export interface BattleArt {
  id: string;
  name: string;
  element: ElementId | null;
  multiplier: number;
  cost: number;
  gap: number;
}

export interface BattleSummary {
  rewards: ItemAmount[];
  injury: InjurySeverity | null;
  roundsCleared: number;
  totalRounds: number;
  ending: string | null;
  note: string | null;
}

export interface BattleState {
  title: string;
  target: RaidTarget;
  rounds: RaidRound[];
  roundIndex: number;
  seed: number;
  nextOfferSeed: number;
  turn: number;
  qiSpent: number;
  roundTurns: number;
  canFlee: boolean;
  player: {
    hp: number;
    hpMax: number;
    power: number;
    qinggong: number;
    element: ElementId | null;
    weaponName: string;
    arts: BattleArt[];
    qi: number;
    qiMax: number;
    qiRegen: number;
  };
  enemyHp: number;
  enemyMoveIndex: number;
  nextThreshold: number;
  log: BattleEvent[];
  newFrom: number;
  result: BattleOutcome | null;
  summary: BattleSummary | null;
  artUses: Record<string, number>;
}

const THRESHOLDS = [
  { key: "at75", fraction: 0.75 },
  { key: "at50", fraction: 0.5 },
  { key: "at25", fraction: 0.25 },
] as const;

const STALEMATE_TURNS = Math.ceil(CONFIG.battleTurnLimit / 2);

const foeOf = (b: BattleState): RaidEnemy => b.rounds[b.roundIndex].enemy;
const foeHpMax = (b: BattleState): number => maxHp(foeOf(b).power);
const isAmbush = (target: RaidTarget): boolean => target.kind === "generated" && target.seed !== undefined;

function emit(b: BattleState, kind: BattleEventKind, text: string, speaker?: string): void {
  b.log.push({
    kind,
    text,
    speaker,
    playerHp: Math.max(0, b.player.hp),
    playerHpMax: b.player.hpMax,
    enemyName: foeOf(b).name,
    enemyHp: Math.max(0, b.enemyHp),
    enemyHpMax: foeHpMax(b),
  });
}

function rollDamage(
  attackPower: number,
  multiplier: number,
  attackElement: ElementId | null,
  defenderElement: ElementId | null,
  defencePower: number,
  rng: Rng,
): { amount: number; modifier: number } {
  const modifier = elementModifier(attackElement, defenderElement);
  const variance =
    CONFIG.battleVarianceMin + rng() * (CONFIG.battleVarianceMax - CONFIG.battleVarianceMin);
  const raw = attackPower * CONFIG.battleAttackFactor * multiplier * modifier * variance;
  return {
    amount: Math.max(1, Math.round(raw - defencePower * CONFIG.battleDefenceFactor)),
    modifier,
  };
}

const note = (modifier: number) =>
  modifier > 1 ? " (element advantage)" : modifier < 1 ? " (resisted)" : "";

export function battleBlockedReason(state: GameState, target: RaidTarget): string | null {
  if (state.player.battle) return "A battle is already in progress.";
  return raidBlockedReason(state, target);
}

function beginRound(b: BattleState, index: number): void {
  b.roundIndex = index;
  b.roundTurns = 0;
  b.nextThreshold = 0;
  b.enemyMoveIndex = 0;
  const round = b.rounds[index];
  b.enemyHp = maxHp(round.enemy.power);

  if (round.recovery) {
    b.player.hp = Math.min(b.player.hpMax, b.player.hp + b.player.hpMax * round.recovery);
    emit(b, "recovery", "You catch your breath and recover some strength.");
  }
  const foe = round.enemy;
  const label = foe.title ? `${foe.name}, ${foe.title}` : foe.name;
  const faster =
    enemyQinggong(foe) > (b.player.qinggong ?? b.player.power)
      ? ` ${foe.name} is faster and will act first.`
      : "";
  emit(
    b,
    "round",
    (b.rounds.length > 1 ? `Round ${index + 1} of ${b.rounds.length}: ${round.label}` : `You face ${label}.`) +
    faster,
  );
  if (foe.dialogue?.start) emit(b, "dialogue", foe.dialogue.start, foe.name);
}

export function startBattle(state: GameState, target: RaidTarget, nextOfferSeed: number): GameState | null {
  if (battleBlockedReason(state, target) !== null) return null;

  const { title, rounds } = resolveRaid(state, target);
  const combatant = playerCombatant(state);
  const arts: BattleArt[] = state.player.external.equipped.map((id) => {
    const def = externalTechniqueDef(id);
    const upgrades = upgradesOf(state.player, id);
    const gap = Math.max(0, state.player.realmIndex - artTier(state.player, def));
    return {
      id,
      name: artName(state.player, def),
      element: def.element,
      multiplier:
        CONFIG.battleArtMultiplier *
        (1 + CONFIG.artUpgradeDamageStep * upgrades) *
        (1 + externalPowerContribution(state.player, def)) *
        CONFIG.battleArtDecay ** gap,
      cost: artQiCost(state.player, def),
      gap,
    };
  });
  const weaponId = state.player.equipment.weapon;
  const hpMax = maxHp(combatant.power);
  const pool = battleQiPool(state);

  const battle: BattleState = {
    title,
    target,
    rounds,
    roundIndex: 0,
    seed:
      target.kind === "spar"
        ? target.seed
        : target.kind === "generated" && target.seed !== undefined
          ? target.seed
          : state.player.raids.offerSeed,
    nextOfferSeed: nextOfferSeed | 0,
    turn: 0,
    qiSpent: 0,
    artUses: {},
    roundTurns: 0,
    canFlee: target.kind === "generated" || target.kind === "spar",
    player: {
      hp: hpMax,
      hpMax,
      power: combatant.power,
      qinggong: playerQinggong(state),
      element: combatant.element,
      weaponName: weaponId ? (ITEMS.find((i) => i.id === weaponId)?.name ?? "your fists") : "your fists",
      arts,
      qi: pool,
      qiMax: pool,
      qiRegen: battleQiRegen(state, pool),
    },
    enemyHp: 0,
    enemyMoveIndex: 0,
    nextThreshold: 0,
    log: [],
    newFrom: 0,
    result: null,
    summary: null,
  };
  beginRound(battle, 0);
  return { ...state, player: { ...state.player, battle } };
}

export function battleItems(state: GameState): { id: string; name: string; count: number; fraction: number }[] {
  return ITEMS.filter((i) => i.battleUse && itemCount(state, i.id) > 0).map((i) => ({
    id: i.id,
    name: i.name,
    count: itemCount(state, i.id),
    fraction: i.battleUse!.fraction,
  }));
}

function playerStrike(
  b: BattleState,
  rng: Rng,
  text: string,
  multiplier: number,
  element: ElementId | null,
): void {
  const foe = foeOf(b);
  const { amount, modifier } = rollDamage(b.player.power, multiplier, element, foe.element, foe.power, rng);
  b.enemyHp -= amount;
  emit(b, "attack", `${text}: ${amount} damage${note(modifier)}`);

  while (
    b.enemyHp > 0 &&
    b.nextThreshold < THRESHOLDS.length &&
    b.enemyHp / foeHpMax(b) <= THRESHOLDS[b.nextThreshold].fraction
  ) {
    const line = foe.dialogue?.[THRESHOLDS[b.nextThreshold].key];
    if (line) emit(b, "dialogue", line, foe.name);
    b.nextThreshold++;
  }
}

function enemyTurn(b: BattleState, rng: Rng): void {
  const foe = foeOf(b);
  const move = foe.moves[b.enemyMoveIndex % foe.moves.length];
  b.enemyMoveIndex++;
  const { amount, modifier } = rollDamage(foe.power, 1, foe.element, b.player.element, b.player.power, rng);
  b.player.hp -= amount;
  emit(b, "attack", `${foe.name} uses ${move}: ${amount} damage${note(modifier)}`);
}

function enemyDefeated(b: BattleState): boolean {
  const foe = foeOf(b);
  if (foe.dialogue?.defeat) emit(b, "dialogue", foe.dialogue.defeat, foe.name);
  emit(b, "result", `${foe.name} is defeated.`);
  if (b.roundIndex + 1 < b.rounds.length) {
    beginRound(b, b.roundIndex + 1);
    return false;
  }
  return true;
}

function injuryFor(b: BattleState, outcome: BattleOutcome): InjurySeverity | null {
  if (outcome === "victory" || outcome === "fled") return null;
  if (outcome === "stalemate") return "minor";
  const enemyLeft = b.enemyHp / foeHpMax(b);
  return enemyLeft < 0.25 ? "minor" : enemyLeft < 0.7 ? "moderate" : "severe";
}

function finish(state: GameState, b: BattleState, outcome: BattleOutcome): GameState {
  b.result = outcome;
  b.player.hp = Math.max(0, b.player.hp);
  b.enemyHp = Math.max(0, b.enemyHp);

  const { boss, tier } = resolveRaid(state, b.target);
  const realmTarget = b.target.kind === "realm" ? b.target : null;
  const sparTarget = b.target.kind === "spar" ? b.target : null;
  const eliminateTarget = b.target.kind === "eliminate" ? b.target : null;
  let note: string | null = null;
  let realmEnding: string | null = null;
  const rng = createRng(b.seed ^ 0x5bd1e995);
  const loot = sparTarget && outcome === "victory" ? sparLoot(state, sparTarget, rng) : null;
  let rewards: ItemAmount[] = [];
  if (outcome === "victory") {
    if (boss) rewards = [...boss.rewards, ...(state.player.raids.bounties[boss.id] ?? [])];
    else if (realmTarget) {
      const { realm, path } = realmPath(realmTarget);
      rewards = [...realm.materials, ...path.legacy.items];
    } else if (loot) rewards = loot.items;
    else if (tier) rewards = rollDrops(state, tier, b.rounds[0].enemy, rng);
  }
  const injury = sparTarget ? null : injuryFor(b, outcome);

  let next = rewards.length > 0 ? addItems(state, rewards) : state;
  if (injury) next = addInjury(next, injury);
  if (outcome === "victory" && isAmbush(b.target) && rng() < CONFIG.mapDropChance) {
    const regions = REGIONS.filter((r) => undiscoveredSects(state).some((s) => s.region === r.id));
    if (regions.length > 0) {
      const region = regions[Math.floor(rng() * regions.length)];
      next = discoverSects(next, SECTS.filter((s) => s.region === region.id).map((s) => s.id));
      note = `The fallen enemy carried a map of the ${region.name}. Every sect there is now marked.`;
    }
  }

  next = { ...next, player: { ...next.player, qi: Math.max(0, next.player.qi - b.qiSpent) } };
  const uses = { ...next.player.external.uses };
  for (const [id, n] of Object.entries(b.artUses ?? {})) uses[id] = (uses[id] ?? 0) + n;
  next = { ...next, player: { ...next.player, external: { ...next.player.external, uses } } };
  if (sparTarget) {
    const settled = settleSpar(next, sparTarget, outcome, loot?.artId ?? null);
    next = settled.state;
    if (settled.note) note = settled.note;
  }
  if (outcome === "victory" && eliminateTarget) {
    const looted = eliminateSect(
      { ...next, player: { ...next.player, battle: null } },
      eliminateTarget.sectId,
    );
    if (looted) {
      next = looted.state;
      rewards = sectDef(eliminateTarget.sectId).treasury.items;
      realmEnding = "PLACEHOLDER: The last defender falls. The sect's halls fall silent.";
      note = looted.note;
    }
  }
  if (outcome === "victory" && realmTarget) {
    const { realm, path } = realmPath(realmTarget);
    const granted = grantLegacy(next, realm, path);
    next = granted.state;
    realmEnding = path.ending;
    if (granted.lines.length > 0) note = granted.lines.join(" ");
  }
  const raids: RaidState = { ...next.player.raids };
  if (outcome !== "fled" && !isAmbush(b.target) && b.target.kind !== "realm" && b.target.kind !== "spar" && b.target.kind !== "eliminate") raids.offerSeed = b.nextOfferSeed | 0;
  if (boss && outcome === "victory") {
    raids.unlocked = raids.unlocked.filter((id) => id !== boss.id);
    raids.cleared = [...raids.cleared, boss.id];
    raids.bounties = Object.fromEntries(Object.entries(raids.bounties).filter(([id]) => id !== boss.id));
  }
  next = { ...next, player: { ...next.player, raids } };
  if (outcome === "victory" && !boss && !sparTarget && !eliminateTarget) next = recordSectProgress(next, "hunt");

  b.summary = {
    rewards,
    injury,
    roundsCleared: outcome === "victory" ? b.rounds.length : b.roundIndex,
    totalRounds: b.rounds.length,
    ending: boss && outcome !== "fled" ? (outcome === "victory" ? boss.story.victory : boss.story.defeat) : realmEnding,
    note,
  };
  return { ...next, player: { ...next.player, battle: b } };
}

export function battleAction(state: GameState, action: BattleAction): GameState | null {
  const current = state.player.battle;
  if (!current || current.result) return null;

  if (action.kind === "flee" && !current.canFlee) return null;
  if (action.kind === "art") {
    const art = current.player.arts.find((a) => a.id === action.id);
    if (!art || current.player.qi < art.cost) return null;
  }
  let next = state;
  if (action.kind === "item") {
    const def = ITEMS.find((i) => i.id === action.id);
    if (!def?.battleUse) return null;
    const paid = spendItems(state, [{ id: action.id, amount: 1 }]);
    if (!paid) return null;
    next = paid;
  }

  const b = structuredClone(current);
  const rng = createRng(b.seed + b.turn * 7919);
  b.newFrom = b.log.length;
  b.turn++;
  b.roundTurns++;
  const foe = foeOf(b);
  const enemyFirst = !playerActsFirst(b.player.qinggong ?? b.player.power, enemyQinggong(foe));

  const foeStrikes = (): GameState | null => {
    enemyTurn(b, rng);
    if (b.player.hp > 0) return null;
    emit(b, "result", `You are defeated by ${foe.name}.`);
    return finish(next, b, "defeat");
  };

  if (enemyFirst) {
    const over = foeStrikes();
    if (over) return over;
  }

  switch (action.kind) {
    case "attack":
      playerStrike(b, rng, `You attack with ${b.player.weaponName}`, CONFIG.battleBasicMultiplier, null);
      break;
    case "art": {
      const art = b.player.arts.find((a) => a.id === action.id)!;
      b.player.qi -= art.cost;
      b.qiSpent += art.cost;
      playerStrike(b, rng, `You use ${art.name}`, art.multiplier, art.element);
      b.artUses = { ...b.artUses, [art.id]: (b.artUses?.[art.id] ?? 0) + 1 };
      break;
    }
    case "item": {
      const def = ITEMS.find((i) => i.id === action.id)!;
      const before = b.player.hp;
      b.player.hp = Math.min(b.player.hpMax, b.player.hp + b.player.hpMax * def.battleUse!.fraction);
      emit(b, "recovery", `You use ${def.name} and recover ${Math.round(b.player.hp - before)} HP.`);
      break;
    }
    case "flee": {
      const chance = fleeChance(b.player.qinggong ?? b.player.power, enemyQinggong(foe));
      if (rng() < chance) {
        emit(b, "result", "You escape from the fight.");
        return finish(next, b, "fled");
      }
      emit(b, "attack", "You couldn't get away!");
      break;
    }
  }

  if (b.enemyHp <= 0) {
    if (enemyDefeated(b)) return finish(next, b, "victory");
  } else {
    if (!enemyFirst) {
      const over = foeStrikes();
      if (over) return over;
    }
    if (b.roundTurns >= STALEMATE_TURNS) {
      emit(b, "result", "Neither side can break the other. The fight ends in a stalemate.");
      return finish(next, b, "stalemate");
    }
  }

  b.player.qi = Math.min(b.player.qiMax, b.player.qi + b.player.qiRegen);
  return { ...next, player: { ...next.player, battle: b } };
}

export function dismissBattle(state: GameState): GameState | null {
  if (!state.player.battle?.result) return null;
  return { ...state, player: { ...state.player, battle: null } };
}