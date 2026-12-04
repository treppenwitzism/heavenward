import { describe, expect, it } from "vitest";
import { EQUIP_SLOTS, ITEMS } from "./definitions/items";
import { REALMS } from "./definitions/realms";
import { equipBlockedReason, equipItem, unequipItem } from "./equipment";
import { addItems, itemCount } from "./inventory";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";

const start = () => createInitialState(0, TEST_CHARACTER);
const give = (id: string) => addItems(start(), [{ id, amount: 1 }]);

describe("equipment catalogue", () => {
  it("covers every slot and uses valid realms", () => {
    for (const slot of EQUIP_SLOTS) {
      expect(ITEMS.some((i) => i.equip?.slot === slot)).toBe(true);
    }
    for (const item of ITEMS) {
      if (item.equip) {
        expect(REALMS.some((r) => r.id === item.equip!.minRealmId)).toBe(true);
      }
    }
  });
});

describe("equipItem", () => {
  it("refuses items you don't own or can't use yet", () => {
    expect(equipItem(start(), "iron_sword")).toBeNull();
    expect(equipBlockedReason(give("spirit_iron_saber"), "spirit_iron_saber")).toBe(
      "Requires Foundation Establishment",
    );
    expect(equipItem(give("spirit_iron_saber"), "spirit_iron_saber")).toBeNull();
  });

  it("moves the item from the inventory into its slot", () => {
    const after = equipItem(give("iron_sword"), "iron_sword")!;
    expect(after.player.equipment.weapon).toBe("iron_sword");
    expect(itemCount(after, "iron_sword")).toBe(0);
  });

  it("returns the replaced item to the inventory", () => {
    const s = give("iron_sword");
    const both = addItems({ ...s, player: { ...s.player, realmIndex: 1 } }, [
      { id: "spirit_iron_saber", amount: 1 },
    ]);
    const swapped = equipItem(equipItem(both, "iron_sword")!, "spirit_iron_saber")!;
    expect(swapped.player.equipment.weapon).toBe("spirit_iron_saber");
    expect(itemCount(swapped, "iron_sword")).toBe(1);
    expect(itemCount(swapped, "spirit_iron_saber")).toBe(0);
  });
});

describe("unequipItem", () => {
  it("returns the item to the inventory", () => {
    const equipped = equipItem(give("iron_sword"), "iron_sword")!;
    const after = unequipItem(equipped, "weapon")!;
    expect(after.player.equipment.weapon).toBeNull();
    expect(itemCount(after, "iron_sword")).toBe(1);
  });

  it("does nothing for an empty slot", () => {
    expect(unequipItem(start(), "weapon")).toBeNull();
  });
});