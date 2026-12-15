import { describe, expect, it } from "vitest";
import { rollCharacter } from "./character";
import { SPIRIT_STONE } from "./definitions/items";
import { addInjury } from "./effects";
import { addItems, itemCount } from "./inventory";
import { discoverPlace } from "./places";
import { placeActionBlockedReason, visitPlace } from "./placeActions";
import { createRng } from "./rng";
import { cultivationRate } from "./simulate";
import { createInitialState } from "./state";
import type { GameState } from "./types";

const fresh = () => createInitialState(0, rollCharacter(createRng(7)));

const atCave = (s: GameState = fresh()): GameState => {
  const found = discoverPlace(s, "echoing_cave");
  return {
    ...found,
    player: {
      ...found.player,
      position: { region: "eastern_vale", x: 0, y: 0, at: "place:echoing_cave" },
    },
  };
};

const rich = () => addItems(atCave(), [{ id: SPIRIT_STONE, amount: 1000 }]);

describe("visiting a cave, ruin or shrine", () => {
  it("needs the place to be found and you to be there", () => {
    expect(placeActionBlockedReason(fresh(), "echoing_cave", "search")).toBe("You haven't found this place.");
    const found = discoverPlace(fresh(), "echoing_cave");
    expect(placeActionBlockedReason(found, "echoing_cave", "search")).toBe("You are not here.");
    expect(placeActionBlockedReason(atCave(), "echoing_cave", "search")).toBeNull();
  });

  it("villages have no site actions", () => {
    expect(placeActionBlockedReason(fresh(), "willow_ford", "search")).toBe("Nothing to do here.");
  });

  it("searching pays materials and starts the place's cooldown", () => {
    const before = itemCount(atCave(), SPIRIT_STONE);
    const after = visitPlace(atCave(), "echoing_cave", "search", 1)!;
    expect(itemCount(after, SPIRIT_STONE)).toBeGreaterThan(before);
    expect(after.player.places?.results?.echoing_cave).toContain("You search");
    expect(placeActionBlockedReason(after, "echoing_cave", "meditate")).toContain("quiet");

    const later = { ...after, meta: { ...after.meta, lastSimulatedAt: 10 ** 9 } };
    expect(placeActionBlockedReason(later, "echoing_cave", "meditate")).toBeNull();
  });

  it("a cave can hold its gear", () => {
    let found = false;
    for (let seed = 1; seed <= 400 && !found; seed++) {
      const after = visitPlace(atCave(), "echoing_cave", "search", seed)!;
      found = itemCount(after, "spirit_silk_robe") > 0;
    }
    expect(found).toBe(true);
  });

  it("meditating gives Qi", () => {
    const after = visitPlace(atCave(), "echoing_cave", "meditate", 1)!;
    expect(after.player.lifetimeQi).toBeGreaterThan(atCave().player.lifetimeQi);
  });

  it("an offering costs stones", () => {
    expect(placeActionBlockedReason(atCave(), "echoing_cave", "offering")).toContain("costs");
    const before = itemCount(rich(), SPIRIT_STONE);
    const after = visitPlace(rich(), "echoing_cave", "offering", 1)!;
    expect(itemCount(after, SPIRIT_STONE)).toBeLessThan(before);
  });

  it("offerings can bless, heal or give Qi", () => {
    const hurt = addInjury(rich(), "moderate");
    let blessed = false;
    let healed = false;
    let other = false;
    for (let seed = 1; seed <= 200; seed++) {
      const after = visitPlace(hurt, "echoing_cave", "offering", seed)!;
      const hasBlessing = after.player.effects.some((e) => e.id.startsWith("blessing"));
      const hasInjury = after.player.effects.some((e) => e.id.startsWith("injury"));
      if (hasBlessing) blessed = true;
      else if (!hasInjury) healed = true;
      else other = true;
    }
    expect(blessed && healed && other).toBe(true);
  });

  it("a blessing speeds cultivation", () => {
    const base = fresh();
    const blessed: GameState = {
      ...base,
      player: {
        ...base.player,
        effects: [...base.player.effects, { id: "blessing_clarity", remainingSeconds: 100 }],
      },
    };
    expect(cultivationRate(blessed)).toBeGreaterThan(cultivationRate(base));
  });
});