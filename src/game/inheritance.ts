import { CONFIG } from "./config";
import { externalTechniqueDef } from "./definitions/externalTechniques";
import {
  INHERITANCE_REALMS,
  inheritanceDef,
  type InheritanceDef,
  type InheritancePath,
} from "./definitions/inheritance";
import { REALMS } from "./definitions/realms";
import type { GameState, InheritanceState, PlayerState, StudyRecord } from "./types";
import { SPIRIT_STONE } from "./definitions/items";
import { itemCount, spendItems } from "./inventory";
import { comprehensionOf } from "./physique";
import { powerLevel } from "./power";
import { createRng } from "./rng";
import { isAt } from "./travel";

export const emptyInheritance = (): InheritanceState => ({
  found: [],
  cleared: [],
  bonuses: { qiRate: 0, qinggong: 0 },
});

export const inheritanceOf = (player: PlayerState): InheritanceState =>
  player.inheritance ?? emptyInheritance();

const requiredRealm = (def: InheritanceDef): number => REALMS.findIndex((r) => r.id === def.minRealmId);

export function discoverableRealms(state: GameState): InheritanceDef[] {
  const { found, cleared } = inheritanceOf(state.player);
  return INHERITANCE_REALMS.filter(
    (r) => !found.includes(r.id) && !cleared.includes(r.id) && state.player.realmIndex >= requiredRealm(r),
  );
}

export function discoverRealm(state: GameState, id: string): GameState {
  const inheritance = inheritanceOf(state.player);
  if (inheritance.found.includes(id)) return state;
  return {
    ...state,
    player: { ...state.player, inheritance: { ...inheritance, found: [...inheritance.found, id] } },
  };
}

export function realmBlockedReason(state: GameState, id: string): string | null {
  const inheritance = inheritanceOf(state.player);
  if (inheritance.cleared.includes(id)) return "Already explored";
  if (!inheritance.found.includes(id)) return "Location unknown";
  const def = inheritanceDef(id);
  const required = requiredRealm(def);
  if (state.player.realmIndex < required) return `Requires ${REALMS[required].name}`;
  return null;
}

export function realmPath(target: { id: string; path: string }): { realm: InheritanceDef; path: InheritancePath } {
  const realm = inheritanceDef(target.id);
  return { realm, path: realm.paths.find((p) => p.id === target.path) ?? realm.paths[0] };
}

export function grantLegacy(
  state: GameState,
  realm: InheritanceDef,
  path: InheritancePath,
): { state: GameState; lines: string[] } {
  const lines: string[] = [];
  let { external } = state.player;
  const inheritance = inheritanceOf(state.player);
  let { qiRate, qinggong } = inheritance.bonuses;

  const art = path.legacy.art;
  if (art && !external.learned.includes(art)) {
    const hasSlot = external.equipped.length < CONFIG.externalTechniqueSlots;
    external = {
      ...external,
      learned: [...external.learned, art],
      equipped: hasSlot ? [...external.equipped, art] : external.equipped,
    };
    lines.push(`You learned ${externalTechniqueDef(art).name}.`);
  }
  if (path.legacy.bonus?.qiRate) {
    qiRate += path.legacy.bonus.qiRate;
    lines.push(`Your Qi gathers ${Math.round(path.legacy.bonus.qiRate * 100)}% faster, for good.`);
  }
  if (path.legacy.bonus?.qinggong) {
    qinggong += path.legacy.bonus.qinggong;
    lines.push(`You move ${Math.round(path.legacy.bonus.qinggong * 100)}% faster, for good.`);
  }

  return {
    lines,
    state: {
      ...state,
      player: {
        ...state.player,
        external,
        inheritance: {
          ...inheritance,
          cleared: [...inheritance.cleared, realm.id],
          bonuses: { qiRate, qinggong },
        },
      },
    },
  };
}

export type StudyStatus =
  | { phase: "none" }
  | { phase: "studying"; secondsLeft: number }
  | { phase: "done"; tier: StudyRecord["tier"] };

export function studyStatus(state: GameState, id: string): StudyStatus {
  const record = inheritanceOf(state.player).studies?.[id];
  if (!record) return { phase: "none" };
  const left = record.readyAt - state.meta.lastSimulatedAt;
  if (left > 0) return { phase: "studying", secondsLeft: Math.ceil(left / 1000) };
  return { phase: "done", tier: record.tier };
}

export function studyBlockedReason(state: GameState, id: string): string | null {
  const blocked = realmBlockedReason(state, id);
  if (blocked) return blocked;
  if (state.player.battle) return "Not during a fight.";
  if (!isAt(state.player, `realm:${id}`)) return "You are not here.";
  if (studyStatus(state, id).phase !== "none") return "You have already studied this entrance.";
  if (itemCount(state, SPIRIT_STONE) < CONFIG.studyStones) {
    return `Studying costs ${CONFIG.studyStones} spirit stones.`;
  }
  return null;
}

export function attemptStudy(state: GameState, id: string, seed: number): GameState | null {
  if (studyBlockedReason(state, id) !== null) return null;
  const paid = spendItems(state, [{ id: SPIRIT_STONE, amount: CONFIG.studyStones }]);
  if (!paid) return null;

  const total = comprehensionOf(state.player) + (createRng(seed)() - 0.5) * CONFIG.studySpread;
  const tier: StudyRecord["tier"] =
    total >= CONFIG.studyExcellentAt ? 2 : total >= CONFIG.studyGoodAt ? 1 : 0;

  const inheritance = inheritanceOf(paid.player);
  return {
    ...paid,
    player: {
      ...paid.player,
      inheritance: {
        ...inheritance,
        studies: {
          ...inheritance.studies,
          [id]: { readyAt: state.meta.lastSimulatedAt + CONFIG.studyMinutes * 60_000, tier },
        },
      },
    },
  };
}

export function studyHint(state: GameState, id: string): string {
  const def = inheritanceDef(id);
  const hardest = Math.max(
    ...def.trial.map((r) => r.enemy.power),
    ...def.paths.flatMap((p) => p.rounds.map((r) => r.enemy.power)),
  );
  const ratio = hardest / Math.max(1, powerLevel(state).total);
  if (ratio < 0.6) return "Whatever waits inside feels well within your reach.";
  if (ratio < 1) return "Whatever waits inside feels like it will test you.";
  if (ratio < 1.5) return "Whatever waits inside feels dangerous. You would be wise to be strong.";
  return "Whatever waits inside feels far beyond you.";
}