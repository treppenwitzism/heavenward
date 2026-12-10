import { CONFIG } from "./config";
import { externalTechniqueDef } from "./definitions/externalTechniques";
import {
  INHERITANCE_REALMS,
  inheritanceDef,
  type InheritanceDef,
  type InheritancePath,
} from "./definitions/inheritance";
import { REALMS } from "./definitions/realms";
import type { GameState, InheritanceState, PlayerState } from "./types";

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
          found: inheritance.found,
          cleared: [...inheritance.cleared, realm.id],
          bonuses: { qiRate, qinggong },
        },
      },
    },
  };
}