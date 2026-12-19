import { CONFIG } from "./config";
import type { RaidEnemy, RaidRound } from "./definitions/raids";
import { SECT_RANKS, sectDef } from "./definitions/sects";
import { realmPower } from "./power";
import { sparEnemy } from "./spar";

export function sectMaster(sectId: string): RaidEnemy {
  const sect = sectDef(sectId);
  return {
    name: "Sect Master",
    title: sect.name,
    power: realmPower(sect.realmIndex, 0) * CONFIG.eliminateMasterRatio,
    element: null,
    moves: ["Master's Decree", "Heaven-Shaking Palm", "Sect Guardian Seal"],
    dialogue: {
      start: "PLACEHOLDER: So you are the one who has come to end us.",
      at50: "PLACEHOLDER: Our founders watch. I will not yield.",
      defeat: "PLACEHOLDER: Then the sect ends with me.",
    },
  };
}

export function eliminationRounds(sectId: string): RaidRound[] {
  const rounds: RaidRound[] = SECT_RANKS.map((rank, i) => ({
    label: rank.name,
    enemy: sparEnemy(sectId, i),
    ...(i > 0 ? { recovery: CONFIG.eliminateRecovery } : {}),
  }));
  rounds.push({
    label: "The Sect Master",
    enemy: sectMaster(sectId),
    recovery: CONFIG.eliminateRecovery,
  });
  return rounds;
}