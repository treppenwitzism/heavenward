import { CONFIG } from "./config";
import { effectDef } from "./definitions/effects";
import { externalTechniqueDef } from "./definitions/externalTechniques";
import { SPIRIT_HERB, SPIRIT_STONE, essenceId, itemDef } from "./definitions/items";
import { placeDef, type PlaceKind } from "./definitions/places";
import { addItems, itemCount, spendItems, type ItemAmount } from "./inventory";
import { isPlaceKnown, placesOf } from "./places";
import { createRng, type Rng } from "./rng";
import { cultivationRate } from "./simulate";
import { isAt } from "./travel";
import type { ActiveEffect, GameState } from "./types";

export type PlaceAction = "search" | "meditate" | "offering";
export const PLACE_ACTIONS: readonly PlaceAction[] = ["search", "meditate", "offering"];
export const PLACE_ACTION_LABELS: Record<PlaceAction, string> = {
  search: "Search",
  meditate: "Meditate",
  offering: "Make an offering",
};

type SiteKind = Exclude<PlaceKind, "village">;

const SITE: Record<SiteKind, { search: number; meditate: number; offering: number }> = {
  cave: { search: 1, meditate: 1.5, offering: 1 },
  ruin: { search: 1.5, meditate: 0.75, offering: 1 },
  shrine: { search: 0.5, meditate: 1, offering: 1.5 },
};

const between = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

export function offeringCost(state: GameState): number {
  return Math.max(
    1,
    Math.round(CONFIG.offeringStones * CONFIG.raidRewardRealmMultiplier ** state.player.realmIndex),
  );
}

export function placeActionBlockedReason(
  state: GameState,
  placeId: string,
  action: PlaceAction,
): string | null {
  const def = placeDef(placeId);
  if (def.kind === "village") return "Nothing to do here.";
  if (!isPlaceKnown(state, def)) return "You haven't found this place.";
  if (state.player.battle) return "Not during a fight.";
  if (!isAt(state.player, `place:${placeId}`)) return "You are not here.";

  const ready = placesOf(state).readyAt[placeId] ?? 0;
  const now = state.meta.lastSimulatedAt;
  if (now < ready) return `The place is quiet for now (${Math.ceil((ready - now) / 1000)}s).`;

  if (action === "offering" && itemCount(state, SPIRIT_STONE) < offeringCost(state)) {
    return `An offering costs ${offeringCost(state)} spirit stones.`;
  }
  return null;
}

function addQi(state: GameState, gain: number): GameState {
  return {
    ...state,
    player: {
      ...state.player,
      qi: state.player.qi + gain,
      lifetimeQi: state.player.lifetimeQi + gain,
    },
  };
}

function qiLump(state: GameState, minutes: number): number {
  return Math.floor(cultivationRate(state) * 60 * minutes);
}

function addBlessing(state: GameState, id: string, durationFactor: number): GameState {
  const def = effectDef(id);
  const effects: ActiveEffect[] = [
    ...state.player.effects.filter((e) => e.id !== id),
    { id, remainingSeconds: def.durationSeconds * durationFactor },
  ];
  return { ...state, player: { ...state.player, effects } };
}

const itemList = (items: ItemAmount[]) =>
  items.map((r) => `${r.amount} × ${itemDef(r.id).name}`).join(", ");

export function visitPlace(
  state: GameState,
  placeId: string,
  action: PlaceAction,
  seed: number,
): GameState | null {
  if (placeActionBlockedReason(state, placeId, action) !== null) return null;

  const def = placeDef(placeId);
  const mult = SITE[def.kind as SiteKind];
  const rng = createRng(seed);
  const scale = CONFIG.raidRewardRealmMultiplier ** state.player.realmIndex;
  let next = state;
  let text: string;

  if (action === "search") {
    const m = mult.search;
    const rewards: ItemAmount[] = [
      { id: SPIRIT_STONE, amount: Math.max(1, Math.round(between(rng, 8, 20) * scale * m)) },
      { id: SPIRIT_HERB, amount: Math.max(1, Math.round(between(rng, 2, 5) * scale * m)) },
    ];
    const { elements } = state.player.root;
    const element = elements[Math.floor(rng() * elements.length)];
    if (element && rng() < 0.4) rewards.push({ id: essenceId(element), amount: between(rng, 1, 2) });

    const gear = def.gear ?? [];
    if (gear.length > 0 && rng() < CONFIG.searchGearChance * m) {
      rewards.push({ id: gear[Math.floor(rng() * gear.length)], amount: 1 });
    }
    next = addItems(next, rewards);
    text = `You search ${def.name} and find: ${itemList(rewards)}.`;

    const arts = (def.arts ?? []).filter((id) => !state.player.external.learned.includes(id));
    if (arts.length > 0 && rng() < CONFIG.searchArtChance * m) {
      const artId = arts[Math.floor(rng() * arts.length)];
      next = {
        ...next,
        player: {
          ...next.player,
          external: { ...next.player.external, learned: [...next.player.external.learned, artId] },
        },
      };
      text += ` Hidden among the finds is an old manual. You learn ${externalTechniqueDef(artId).name}.`;
    }
  } else if (action === "meditate") {
    const gain = qiLump(state, CONFIG.placeMeditateMinutes * mult.meditate);
    next = addQi(state, gain);
    text = `You meditate at ${def.name}. The stillness here settles into you: +${gain.toLocaleString()} Qi.`;
  } else {
    const paid = spendItems(state, [{ id: SPIRIT_STONE, amount: offeringCost(state) }]);
    if (!paid) return null;
    next = paid;

    const roll = rng();
    const injured = next.player.effects.some((e) => effectDef(e.id).group === "injury");
    if (roll < 0.3 || roll < 0.6) {
      const id = roll < 0.3 ? "blessing_clarity" : "blessing_might";
      next = addBlessing(next, id, mult.offering);
      const minutes = Math.round((effectDef(id).durationSeconds * mult.offering) / 60);
      text = `The offering is accepted. You receive the ${effectDef(id).name} for ${minutes} minutes.`;
    } else if (roll < 0.8 && injured) {
      next = {
        ...next,
        player: {
          ...next.player,
          effects: next.player.effects.filter((e) => effectDef(e.id).group !== "injury"),
        },
      };
      text = "The offering is accepted. A warm light closes your wounds.";
    } else {
      const gain = qiLump(next, CONFIG.placeMeditateMinutes * 3 * mult.offering);
      next = addQi(next, gain);
      text = `The offering is accepted. A rush of understanding: +${gain.toLocaleString()} Qi.`;
    }
  }

  const places = placesOf(next);
  return {
    ...next,
    player: {
      ...next.player,
      places: {
        ...places,
        readyAt: {
          ...places.readyAt,
          [placeId]: state.meta.lastSimulatedAt + CONFIG.placeCooldownSeconds * 1000,
        },
        results: { ...(places.results ?? {}), [placeId]: text },
      },
    },
  };
}