import { EQUIP_SLOTS, itemDef, type EquipSlot } from "./definitions/items";
import { REALMS } from "./definitions/realms";
import { addItems, itemCount, spendItems } from "./inventory";
import type { GameState } from "./types";

export function emptyEquipment(): Record<EquipSlot, string | null> {
  return Object.fromEntries(EQUIP_SLOTS.map((slot) => [slot, null])) as Record<
    EquipSlot,
    string | null
  >;
}

export function equipBlockedReason(state: GameState, itemId: string): string | null {
  const equip = itemDef(itemId).equip;
  if (!equip) return "Not equipment";
  if (itemCount(state, itemId) < 1) return "You don't have this item";

  const requiredRealm = REALMS.findIndex((r) => r.id === equip.minRealmId);
  if (state.player.realmIndex < requiredRealm) {
    return `Requires ${REALMS[requiredRealm].name}`;
  }
  return null;
}

export function equipItem(state: GameState, itemId: string): GameState | null {
  const equip = itemDef(itemId).equip;
  if (!equip || equipBlockedReason(state, itemId) !== null) return null;

  let next = spendItems(state, [{ id: itemId, amount: 1 }]);
  if (!next) return null;

  const previous = next.player.equipment[equip.slot];
  if (previous) next = addItems(next, [{ id: previous, amount: 1 }]);

  return {
    ...next,
    player: {
      ...next.player,
      equipment: { ...next.player.equipment, [equip.slot]: itemId },
    },
  };
}

export function unequipItem(state: GameState, slot: EquipSlot): GameState | null {
  const current = state.player.equipment[slot];
  if (!current) return null;

  const next = addItems(state, [{ id: current, amount: 1 }]);
  return {
    ...next,
    player: { ...next.player, equipment: { ...next.player.equipment, [slot]: null } },
  };
}