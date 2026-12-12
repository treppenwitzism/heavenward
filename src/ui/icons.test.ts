import { describe, expect, it } from "vitest";
import { EFFECTS } from "../game/definitions/effects";
import { ELEMENT_IDS, WEAPON_IDS } from "../game/definitions/innate";
import { EQUIP_SLOTS, ITEMS } from "../game/definitions/items";

const files = Object.keys(
  import.meta.glob("../assets/icons/**/*.png", { query: "?url", import: "default" }),
);

const KNOWN: Record<string, string[]> = {
  tabs: ["techniques", "combat_arts", "explore", "raids", "sects", "inventory", "character"],
  elements: [...ELEMENT_IDS],
  stats: ["qi", "spirit", "power", ...EFFECTS.map((e) => e.id)],
  weapons: [...WEAPON_IDS],
  items: ITEMS.filter((i) => i.category !== "equipment").map((i) => i.id),
  gear: ITEMS.filter((i) => i.category === "equipment").map((i) => i.id),
  slots: [...EQUIP_SLOTS],
  commands: ["attack", "art", "item", "flee"],
  map: ["sect", "village", "cave", "ruin", "camp", "trade", "abode", "boss", "realm", "unknown", "current"],
};

const have = files.map((path) => {
  const [, group, name] = path.match(/icons\/([^/]+)\/([^/]+)\.png$/) ?? [];
  return { path, group, name };
});

describe("icon files", () => {
  it("all have a recognised group and name", () => {
    const unknown = have.filter((f) => !KNOWN[f.group]?.includes(f.name)).map((f) => f.path);
    expect(unknown).toEqual([]);
  });

  it("report what is still missing", () => {
    const missing = Object.entries(KNOWN).flatMap(([group, ids]) =>
      ids.filter((id) => !have.some((f) => f.group === group && f.name === id)).map((id) => `${group}/${id}`),
    );
    console.info(`Missing icons (${missing.length}):\n${missing.join("\n")}`);
    expect(true).toBe(true);
  });
});