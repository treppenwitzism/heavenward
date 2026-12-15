import { CONFIG } from "./config";
import { effectDef } from "./definitions/effects";
import { SPIRIT_STONE } from "./definitions/items";
import { PLACES } from "./definitions/places";
import { itemCount, spendItems } from "./inventory";
import { isAt, positionOf } from "./travel";
import type { GameState, PlayerState } from "./types";

export function isResting(player: PlayerState): boolean {
  return (
    !!player.rest &&
    !player.travel &&
    !player.battle &&
    positionOf(player).at === player.rest.at
  );
}

export function isAbodeSpot(state: GameState, locationId: string): boolean {
  if (locationId.startsWith("abode:")) return true;
  const sectId = state.player.sects.abodeSectId;
  return !!sectId && locationId === `sect:${sectId}`;
}

const isVillage = (locationId: string) =>
  PLACES.some((p) => `place:${p.id}` === locationId && p.kind === "village");

export function innCost(state: GameState): number {
  return Math.max(1, Math.round(CONFIG.innStones * CONFIG.raidRewardRealmMultiplier ** state.player.realmIndex));
}

export function isInjured(state: GameState): boolean {
  return state.player.effects.some((e) => effectDef(e.id).group === "injury");
}

export function restBlockedReason(state: GameState, locationId: string): string | null {
  if (state.player.battle) return "Not during a fight.";
  if (!isAt(state.player, locationId)) return "You are not here.";
  const village = isVillage(locationId);
  if (!village && !isAbodeSpot(state, locationId)) return "You cannot rest here.";
  if (isResting(state.player)) return "You are already resting.";
  if (!isInjured(state)) return "You are not hurt.";
  if (village && itemCount(state, SPIRIT_STONE) < innCost(state)) {
    return `The inn costs ${innCost(state)} spirit stones.`;
  }
  return null;
}

export function startRest(state: GameState, locationId: string): GameState | null {
  if (restBlockedReason(state, locationId) !== null) return null;
  let next = state;
  if (isVillage(locationId)) {
    const paid = spendItems(state, [{ id: SPIRIT_STONE, amount: innCost(state) }]);
    if (!paid) return null;
    next = paid;
  }
  return { ...next, player: { ...next.player, rest: { at: locationId } } };
}

export function endRest(state: GameState): GameState | null {
  if (!state.player.rest) return null;
  return { ...state, player: { ...state.player, rest: null } };
}