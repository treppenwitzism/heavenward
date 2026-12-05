import type { ElementId } from "./innate";

// ---- Generated raids ----
export type RaidTier = "easy" | "even" | "hard" | "elite";

export interface TierDef {
  id: RaidTier;
  name: string;
  minRatio: number;
  maxRatio: number;
  rewardScale: number;
  equipmentChance: number;
}

export const RAID_TIERS: readonly TierDef[] = [
  { id: "easy", name: "Easy", minRatio: 0.7, maxRatio: 0.85, rewardScale: 1, equipmentChance: 0 },
  { id: "even", name: "Even", minRatio: 0.9, maxRatio: 1.05, rewardScale: 2, equipmentChance: 0.03 },
  { id: "hard", name: "Hard", minRatio: 1.1, maxRatio: 1.3, rewardScale: 4, equipmentChance: 0.08 },
  { id: "elite", name: "Elite", minRatio: 1.35, maxRatio: 1.6, rewardScale: 8, equipmentChance: 0.15 },
];

export interface EnemyTemplate {
  id: string;
  name: string;
  element: ElementId | null;
  moves: string[];
}

export const ENEMY_TEMPLATES: readonly EnemyTemplate[] = [
  { id: "boar", name: "Ironback Spirit Boar", element: "earth", moves: ["Tusk Charge", "Trample"] },
  { id: "serpent", name: "Azure Marsh Serpent", element: "water", moves: ["Venom Fang", "Coil Crush"] },
  { id: "fox", name: "Ember-Tail Fox", element: "fire", moves: ["Flame Pounce", "Scorching Breath"] },
  { id: "tree", name: "Withered Elder Tree", element: "wood", moves: ["Root Lash", "Thorn Barrage"] },
  { id: "blade", name: "Rogue Blade Cultivator", element: "metal", moves: ["Cutting Slash", "Guard Break"] },
  { id: "bandit", name: "Mountain Bandit", element: null, moves: ["Reckless Swing", "Dirty Trick"] },
  { id: "wolf", name: "Gale Wolf", element: "wind", moves: ["Wind Rend", "Pounce"] },
  { id: "spirit", name: "Restless Spirit", element: "yin", moves: ["Chilling Wail", "Soul Touch"] },
];

// ---- Boss raids ----
export type RaidType = "solo" | "gang" | "sect";

export const RAID_TYPE_NAMES: Record<RaidType, string> = {
  solo: "Solo",
  gang: "Gang",
  sect: "Sect",
};

export interface EnemyDialogue {
  start?: string; 
  at75?: string; 
  at50?: string;
  at25?: string;
  defeat?: string; 
}

export interface RaidEnemy {
  name: string;   
  title?: string;
  power: number;  
  element: ElementId | null;
  moves: string[];
  dialogue?: EnemyDialogue;
}

export interface RaidRound {
  label: string;
  enemy: RaidEnemy;
  recovery?: number;
}

export interface BossRaidDef {
  id: string;
  name: string;
  type: RaidType;
  minRealmId: string;
  story: { intro: string; victory: string; defeat: string };
  rounds: RaidRound[]; 
  rewards: { id: string; amount: number }[]; 
}

const enemy = (
  name: string,
  power: number,
  element: ElementId | null,
  moves: string[],
  extra: Pick<RaidEnemy, "title" | "dialogue"> = {},
): RaidEnemy => ({ name, power, element, moves, ...extra });

const squad = (count: number, label: string, foe: RaidEnemy): RaidRound[] =>
  Array.from({ length: count }, (_, i) => ({ label: `${label} ${i + 1}`, enemy: foe }));

const withRecovery = (rounds: RaidRound[], fraction: number): RaidRound[] => [
  { ...rounds[0], recovery: fraction },
  ...rounds.slice(1),
];

export const BOSS_RAIDS: readonly BossRaidDef[] = [
  {
    id: "crimson_ridge_chief",
    name: "The Crimson Ridge Chief",
    type: "solo",
    minRealmId: "qi_refining",
    story: {
      intro: "PLACEHOLDER: A lone bandit chief holds the ridge pass.",
      victory: "PLACEHOLDER: The chief falls and the pass is free.",
      defeat: "PLACEHOLDER: You retreat, bloodied. The chief laughs.",
    },
    rounds: [
      {
        label: "The Chief",
        enemy: enemy("Gao Tianlei", 330, "fire", ["Blazing Cleaver", "Smoke Feint"], {
          title: "Crimson Ridge Chief",
          dialogue: {
            start: "PLACEHOLDER: Another fool wandering into my pass.",
            at75: "PLACEHOLDER: Not bad. You've got some skill.",
            at50: "PLACEHOLDER: Enough games. I'll show you real fire!",
            at25: "PLACEHOLDER: Impossible... I won't fall to a nobody!",
            defeat: "PLACEHOLDER: The ridge... is yours...",
          },
        }),
      },
    ],
    rewards: [
      { id: "spirit_stone", amount: 150 },
      { id: "essence_fire", amount: 3 },
      { id: "beast_hide_armor", amount: 1 },
    ],
  },
  {
    id: "black_pine_gang",
    name: "The Black Pine Gang",
    type: "gang",
    minRealmId: "qi_refining",
    story: {
      intro: "PLACEHOLDER: A gang of thugs guards their boss's hideout.",
      victory: "PLACEHOLDER: The gang scatters when their boss falls.",
      defeat: "PLACEHOLDER: The thugs drag you out and dump you at the road.",
    },
    rounds: [
      ...squad(3, "Thug", enemy("Black Pine Thug", 240, null, ["Rusty Cleave", "Dirty Kick"])),
      {
        label: "Gang Boss",
        recovery: 0.25,
        enemy: enemy("Han Wuji", 420, "earth", ["Boulder Fist", "Stone Skin Slam"], {
          title: "Black Pine Boss",
          dialogue: {
            start: "PLACEHOLDER: You cut through my boys? Then you answer to me.",
            at75: "PLACEHOLDER: Hah! A scratch.",
            at50: "PLACEHOLDER: Alright. No more holding back.",
            at25: "PLACEHOLDER: Stay down already!",
            defeat: "PLACEHOLDER: The pines... will remember this...",
          },
        }),
      },
    ],
    rewards: [
      { id: "spirit_stone", amount: 400 },
      { id: "essence_earth", amount: 5 },
      { id: "jade_bracelet", amount: 1 },
    ],
  },
  {
    id: "hollow_moon_sect",
    name: "The Hollow Moon Sect",
    type: "sect",
    minRealmId: "foundation",
    story: {
      intro: "PLACEHOLDER: An entire sect stands between you and its master.",
      victory: "PLACEHOLDER: The Hollow Moon Sect is broken.",
      defeat: "PLACEHOLDER: You are carried from the gates, barely alive.",
    },
    rounds: [
      ...squad(4, "Outer disciple", enemy("Hollow Moon Disciple", 700, "ice", ["Frost Palm", "Moonlit Step"])),
      ...withRecovery(
        squad(3, "Inner disciple", enemy("Hollow Moon Inner Disciple", 1000, "ice", ["Frost Blade", "Moon Veil"])),
        0.5,
      ),
      {
        label: "First Elder",
        recovery: 0.5,
        enemy: enemy("Liu Qingshan", 1400, "yin", ["Shadow Seal", "Waning Moon Strike"], {
          title: "Hollow Moon Elder",
        }),
      },
      {
        label: "Second Elder",
        enemy: enemy("Mo Hanyue", 1400, "yin", ["Shadow Seal", "Waning Moon Strike"], {
          title: "Hollow Moon Elder",
        }),
      },
      {
        label: "Sect Master",
        recovery: 0.5,
        enemy: enemy("Xuan Yueqing", 2000, "yin", ["Eclipse", "Hollow Moon Descent"], {
          title: "Hollow Moon Sect Master",
          dialogue: {
            start: "PLACEHOLDER: So you walked through my whole sect to reach me.",
            at75: "PLACEHOLDER: Impressive. Few get this far.",
            at50: "PLACEHOLDER: The moon does not wane for you.",
            at25: "PLACEHOLDER: No... not like this!",
            defeat: "PLACEHOLDER: Let the moon... close its eye.",
          },
        }),
      },
    ],
    rewards: [
      { id: "spirit_stone", amount: 2000 },
      { id: "essence_yin", amount: 10 },
      { id: "spirit_silk_robe", amount: 1 },
      { id: "ancient_relic_shard", amount: 1 },
    ],
  },
];

export function bossRaidDef(id: string): BossRaidDef {
  const raid = BOSS_RAIDS.find((r) => r.id === id);
  if (!raid) throw new Error(`Unknown boss raid: ${id}`);
  return raid;
}