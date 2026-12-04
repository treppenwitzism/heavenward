import { describe, expect, it } from "vitest";
import { consumeItem } from "./consumables";
import { ITEMS, itemDef } from "./definitions/items";
import { addItems, itemCount, spendItems } from "./inventory";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";

const start = () => createInitialState(0, TEST_CHARACTER);

describe("item catalogue", () => {
  it("has unique ids", () => {
    const ids = ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("inventory", () => {
  it("adds and accumulates items", () => {
    const s = addItems(addItems(start(), [{ id: "spirit_stone", amount: 3 }]), [
      { id: "spirit_stone", amount: 4 },
    ]);
    expect(itemCount(s, "spirit_stone")).toBe(7);
  });

  it("refuses to spend more than you have, changing nothing", () => {
    const s = addItems(start(), [{ id: "spirit_stone", amount: 3 }]);
    expect(spendItems(s, [{ id: "spirit_stone", amount: 4 }])).toBeNull();
    expect(itemCount(s, "spirit_stone")).toBe(3);
  });

  it("removes an item entry when the count reaches zero", () => {
    const s = addItems(start(), [{ id: "spirit_stone", amount: 3 }]);
    const after = spendItems(s, [{ id: "spirit_stone", amount: 3 }])!;
    expect(after.player.inventory).toEqual({});
  });

  it("adds up duplicate costs before checking", () => {
    const s = addItems(start(), [{ id: "spirit_stone", amount: 3 }]);
    const costs = [
      { id: "spirit_stone", amount: 2 },
      { id: "spirit_stone", amount: 2 },
    ];
    expect(spendItems(s, costs)).toBeNull();
  });
});

describe("consumeItem", () => {
  it("Qi pill grants 10 minutes of cultivation", () => {
    const s = addItems(start(), [{ id: "qi_pill", amount: 1 }]);
    const after = consumeItem(s, "qi_pill")!;
    expect(after.player.qi).toBeCloseTo(600); // rate 1.0 x 600s
    expect(after.player.lifetimeQi).toBeCloseTo(600);
    expect(itemCount(after, "qi_pill")).toBe(0);
  });

  it("Calming Incense restores 10 Spirit, up to the maximum", () => {
    const s = start();
    const tired = addItems(
      { ...s, player: { ...s.player, spirit: 50 } },
      [{ id: "calming_incense", amount: 1 }],
    );
    expect(consumeItem(tired, "calming_incense")!.player.spirit).toBe(60);
  });

  it("is refused at full Spirit, without spending the item", () => {
    const s = addItems(start(), [{ id: "calming_incense", amount: 1 }]);
    expect(consumeItem(s, "calming_incense")).toBeNull();
    expect(itemCount(s, "calming_incense")).toBe(1);
  });

  it("is refused for items you don't have or can't use", () => {
    expect(consumeItem(start(), "qi_pill")).toBeNull();
    const s = addItems(start(), [{ id: "spirit_stone", amount: 1 }]);
    expect(consumeItem(s, "spirit_stone")).toBeNull();
    expect(itemDef("spirit_stone").use).toBeUndefined();
  });
});