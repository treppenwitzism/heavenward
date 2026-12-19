import { maxHp, simulateBattle, type BattleEvent, type BattleResult, type Combatant } from "./battle";
import { CONFIG } from "./config";
import type { InjurySeverity } from "./definitions/effects";
import { externalTechniqueDef } from "./definitions/externalTechniques";
import { ITEMS, SPIRIT_HERB, SPIRIT_STONE, essenceId } from "./definitions/items";
import {
  ENEMY_TEMPLATES,
  RAID_TIERS,
  bossRaidDef,
  type BossRaidDef,
  type EnemyTemplate,
  type RaidEnemy,
  type RaidRound,
  type RaidTier,
  type RaidType,
  type TierDef,
} from "./definitions/raids";
import { REALMS } from "./definitions/realms";
import { addInjury } from "./effects";
import { addItems, type ItemAmount } from "./inventory";
import { powerLevel, realmPower } from "./power";
import { createRng, type Rng } from "./rng";
import type { GameState, RaidState } from "./types";
import { inheritanceDef } from "./definitions/inheritance";
import { realmBlockedReason } from "./inheritance";
import { sparBlockedReason, sparFight } from "./spar";
import { eliminationRounds } from "./eliminate";
import { sectDef } from "./definitions/sects";
import { eliminateBlockedReason } from "./sects";

export type RaidTarget =
  | { kind: "generated"; tier: RaidTier; seed?: number }
  | { kind: "boss"; id: string }
  | { kind: "realm"; id: string; path: string }
  | { kind: "spar"; sectId: string; rank: number; seed: number }
  | { kind: "eliminate"; sectId: string };

export interface RaidReport {
  title: string;
  kind: "generated" | RaidType;
  result: "victory" | "defeat" | "stalemate";
  roundsCleared: number;
  totalRounds: number;
  events: BattleEvent[];
  seed: number;
  rewards: ItemAmount[];
  injury: InjurySeverity | null;
  intro: string | null;
  ending: string | null;
}

export function emptyRaidState(seed: number): RaidState {
  return { unlocked: [], cleared: [], offerSeed: seed | 0, bounties: {} };
}

// ---- Generated raids ----

export interface RaidOffer {
  tier: TierDef;
  template: EnemyTemplate;
  ratio: number;
}

export function generateOffer(offerSeed: number, tier: TierDef, tierIndex: number): RaidOffer {
  const rng = createRng(offerSeed + (tierIndex + 1) * 1_000_003);
  const template = ENEMY_TEMPLATES[Math.floor(rng() * ENEMY_TEMPLATES.length)];
  const ratio = tier.minRatio + rng() * (tier.maxRatio - tier.minRatio);
  return { tier, template, ratio };
}

export function offerEnemy(state: GameState, offer: RaidOffer): RaidEnemy {
  const { realmIndex, stageIndex } = state.player;
  const basis = realmPower(realmIndex, stageIndex) * (1 + CONFIG.raidAssumedBonus);
  return {
    name: offer.template.name,
    power: basis * offer.ratio,
    element: offer.template.element,
    moves: offer.template.moves,
  };
}

export function rollDrops(state: GameState, tier: TierDef, foe: RaidEnemy, rng: Rng): ItemAmount[] {
  const realmScale = CONFIG.raidRewardRealmMultiplier ** state.player.realmIndex;
  const drops: ItemAmount[] = [
    { id: SPIRIT_STONE, amount: Math.round(5 * tier.rewardScale * realmScale) },
    { id: SPIRIT_HERB, amount: Math.round(tier.rewardScale * realmScale) },
  ];
  if (foe.element && rng() < 0.4) {
    drops.push({ id: essenceId(foe.element), amount: Math.max(1, Math.round(tier.rewardScale / 2)) });
  }
  if (rng() < tier.equipmentChance) {
    const eligible = ITEMS.filter((item) => {
      if (!item.equip) return false;
      const required = REALMS.findIndex((r) => r.id === item.equip?.minRealmId);
      return required <= state.player.realmIndex;
    });
    if (eligible.length > 0) {
      drops.push({ id: eligible[Math.floor(rng() * eligible.length)].id, amount: 1 });
    }
  }
  return drops;
}

// ---- Boss raids ----

export function raidBlockedReason(state: GameState, target: RaidTarget): string | null {
  if (target.kind === "realm") return realmBlockedReason(state, target.id);
  if (target.kind === "spar") return sparBlockedReason(state, target.sectId, target.rank);
  if (target.kind === "eliminate") return eliminateBlockedReason(state, target.sectId);
  if (target.kind === "generated") return null;
  const boss = bossRaidDef(target.id);
  const { raids, realmIndex } = state.player;
  if (raids.cleared.includes(boss.id)) return "Already cleared";
  if (!raids.unlocked.includes(boss.id)) return "Location unknown";
  const required = REALMS.findIndex((r) => r.id === boss.minRealmId);
  if (realmIndex < required) return `Requires ${REALMS[required].name}`;
  return null;
}

export function unlockRaid(state: GameState, id: string): GameState | null {
  bossRaidDef(id);
  const { raids } = state.player;
  if (raids.unlocked.includes(id) || raids.cleared.includes(id)) return null;
  return {
    ...state,
    player: { ...state.player, raids: { ...raids, unlocked: [...raids.unlocked, id] } },
  };
}

// ---- Fighting ----

export function playerCombatant(state: GameState): Combatant {
  const { external, root } = state.player;
  const moves = external.equipped.map((id) => {
    const def = externalTechniqueDef(id);
    return { name: def.name, element: def.element };
  });
  return {
    name: "You",
    power: powerLevel(state).total,
    element: root.elements[0] ?? null,
    moves: moves.length > 0 ? moves : [{ name: "Basic Strike", element: null }],
  };
}

function enemyCombatant(foe: RaidEnemy): Combatant {
  return {
    name: foe.name,
    power: foe.power,
    element: foe.element,
    moves: foe.moves.map((name) => ({ name, element: foe.element })),
    dialogue: foe.dialogue,
  };
}

export function injurySeverity(fight: BattleResult): InjurySeverity {
  if (fight.winner === "stalemate") return "minor";
  const enemyLeft = fight.enemyHpLeft / fight.enemyHpMax;
  if (enemyLeft < 0.25) return "minor";
  if (enemyLeft < 0.7) return "moderate";
  return "severe";
}

export interface RoundsOutcome {
  result: "victory" | "defeat" | "stalemate";
  roundsCleared: number;
  events: BattleEvent[];
  injury: InjurySeverity | null;
}

export function runRounds(state: GameState, rounds: RaidRound[], rng: Rng): RoundsOutcome {
  const player = playerCombatant(state);
  const hpMax = maxHp(player.power);
  let hp = hpMax;
  let cleared = 0;
  const events: BattleEvent[] = [];

  for (const [index, round] of rounds.entries()) {
    const foe = enemyCombatant(round.enemy);
    const foeHpMax = maxHp(foe.power);
    const marker = (kind: "round" | "recovery", text: string): BattleEvent => ({
      kind,
      text,
      playerHp: hp,
      playerHpMax: hpMax,
      enemyName: foe.name,
      enemyHp: foeHpMax,
      enemyHpMax: foeHpMax,
    });

    if (round.recovery) {
      hp = Math.min(hpMax, hp + hpMax * round.recovery);
      events.push(marker("recovery", "You catch your breath and recover some strength."));
    }

    const foeLabel = round.enemy.title ? `${foe.name}, ${round.enemy.title}` : foe.name;
    events.push(
      marker(
        "round",
        rounds.length > 1
          ? `Round ${index + 1} of ${rounds.length}: ${round.label}`
          : `You face ${foeLabel}.`,
      ),
    );

    const fight = simulateBattle(player, foe, rng, hp);
    events.push(...fight.events);

    if (fight.winner !== "player") {
      return {
        result: fight.winner === "enemy" ? "defeat" : "stalemate",
        roundsCleared: cleared,
        events,
        injury: injurySeverity(fight),
      };
    }
    hp = fight.playerHpLeft;
    cleared++;
  }
  return { result: "victory", roundsCleared: cleared, events, injury: null };
}

export interface ResolvedRaid {
  title: string;
  kind: RaidReport["kind"];
  rounds: RaidRound[];
  boss: BossRaidDef | null;
  tier: TierDef | null;
}

export function resolveRaid(state: GameState, target: RaidTarget): ResolvedRaid {
  if (target.kind === "spar") {
    const { title, rounds } = sparFight(target);
    return { title, kind: "solo", rounds, boss: null, tier: null };
  }
  if (target.kind === "eliminate") {
    return {
      title: `Eliminate: ${sectDef(target.sectId).name}`,
      kind: "sect",
      rounds: eliminationRounds(target.sectId),
      boss: null,
      tier: null,
    };
  }
  if (target.kind === "realm") {
    const realm = inheritanceDef(target.id);
    const path = realm.paths.find((p) => p.id === target.path) ?? realm.paths[0];
    return { title: realm.name, kind: "solo", rounds: [...realm.trial, ...path.rounds], boss: null, tier: null };
  }
  if (target.kind === "boss") {
    const boss = bossRaidDef(target.id);
    return { title: boss.name, kind: boss.type, rounds: boss.rounds, boss, tier: null };
  }
  const index = RAID_TIERS.findIndex((t) => t.id === target.tier);
  const tier = RAID_TIERS[index];
  const foe = offerEnemy(state, generateOffer(target.seed ?? state.player.raids.offerSeed, tier, index));
  return {
    title: target.seed !== undefined ? `Ambush: ${foe.name}` : `${tier.name} raid: ${foe.name}`,
    kind: "generated",
    rounds: [{ label: foe.name, enemy: foe }],
    boss: null,
    tier,
  };
}

export function runRaid(
  state: GameState,
  target: RaidTarget,
  nextSeed: number,
): { state: GameState; report: RaidReport } | null {
  if (raidBlockedReason(state, target) !== null) return null;

  const { title, kind, rounds, boss, tier } = resolveRaid(state, target);
  const rng = createRng(state.player.raids.offerSeed);
  const outcome = runRounds(state, rounds, rng);
  const victory = outcome.result === "victory";

  let rewards: ItemAmount[] = [];
  if (victory) {
    if (boss) rewards = [...boss.rewards, ...(state.player.raids.bounties[boss.id] ?? [])];
    else if (tier) rewards = rollDrops(state, tier, rounds[0].enemy, rng);
  }

  let next = rewards.length > 0 ? addItems(state, rewards) : state;
  if (outcome.injury) next = addInjury(next, outcome.injury);

  const raids: RaidState = { ...next.player.raids, offerSeed: nextSeed | 0 };
  if (boss && victory) {
    raids.unlocked = raids.unlocked.filter((id) => id !== boss.id);
    raids.cleared = [...raids.cleared, boss.id];
    raids.bounties = Object.fromEntries(
      Object.entries(raids.bounties).filter(([id]) => id !== boss.id),
    );
  }
  next = { ...next, player: { ...next.player, raids } };

  return {
    state: next,
    report: {
      title,
      kind,
      result: outcome.result,
      roundsCleared: outcome.roundsCleared,
      totalRounds: rounds.length,
      events: outcome.events,
      seed: state.player.raids.offerSeed,
      rewards,
      injury: outcome.injury,
      intro: boss ? boss.story.intro : null,
      ending: boss ? (victory ? boss.story.victory : boss.story.defeat) : null,
    },
  };
}