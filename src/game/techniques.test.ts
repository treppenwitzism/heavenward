import { describe, expect, it } from "vitest";
import { CONFIG } from "./config";
import { INTERNAL_TECHNIQUES, techniqueDef } from "./definitions/techniques";
import { essenceId, itemDef } from "./definitions/items";
import { REALMS } from "./definitions/realms";
import { addItems, itemCount } from "./inventory";
import { cultivationRate, simulate } from "./simulate";
import { createInitialState } from "./state";
import {
  equipTechnique,
  learnBlockedReason,
  startLearning,
  techniqueQiBonus,
  upgradeCost,
  upgradeTechnique,
} from "./techniques";
import { TEST_CHARACTER } from "./testing";

const sec = (s: number) => s * 1000;
// Ordinary root, Fire element, Fire mastery 10, Qi rate 1.0
const start = () => createInitialState(0, TEST_CHARACTER);

describe("technique catalogue", () => {
  it("has unique ids, valid realms and sane bonuses", () => {
    const ids = INTERNAL_TECHNIQUES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of INTERNAL_TECHNIQUES) {
      expect(REALMS.some((r) => r.id === t.minRealmId)).toBe(true);
      expect(t.qiBonus).toBeGreaterThanOrEqual(0);
      expect(t.qiBonus).toBeLessThanOrEqual(1); // GDD range: 1.00x-2.00x
      expect(techniqueQiBonus(t, CONFIG.techniqueMaxRank)).toBeLessThanOrEqual(1);
      expect(() => itemDef(upgradeCost(t, 1)!.materialId)).not.toThrow();
    }
  });
});

describe("learnBlockedReason", () => {
  it("checks the realm first", () => {
    expect(learnBlockedReason(start(), techniqueDef("azure_river_scripture"))).toBe(
      "Requires Foundation Establishment",
    );
  });

  it("then checks elemental mastery", () => {
    const s = start();
    const inFoundation = { ...s, player: { ...s.player, realmIndex: 1 } };
    expect(learnBlockedReason(inFoundation, techniqueDef("azure_river_scripture"))).toBe(
      "Requires Water mastery 40 (you have 0)",
    );
  });

  it("allows common techniques of any element", () => {
    expect(learnBlockedReason(start(), techniqueDef("starter_water"))).toBeNull();
  });
});

describe("learning", () => {
  it("finishes in time for your own element, then auto-equips", () => {
    const learning = startLearning(start(), "starter_fire")!;
    const early = simulate(learning, sec(599)).state;
    expect(early.player.techniques.learned).toEqual([]);

    const { state } = simulate(learning, sec(600));
    expect(state.player.techniques.learned).toEqual(["starter_fire"]);
    expect(state.player.techniques.equipped).toBe("starter_fire");
    expect(state.player.techniques.learningId).toBeNull();
  });

  it("is half speed outside your root's elements", () => {
    const learning = startLearning(start(), "starter_water")!;
    const { state } = simulate(learning, sec(600));
    expect(state.player.techniques.progress["starter_water"]).toBe(300);
    expect(state.player.techniques.learned).toEqual([]);
    expect(simulate(learning, sec(1200)).state.player.techniques.learned).toEqual([
      "starter_water",
    ]);
  });

  it("keeps progress when you switch to another technique", () => {
    const first = startLearning(start(), "starter_water")!;
    const partway = simulate(first, sec(600)).state; // 300s banked
    const switched = startLearning(partway, "starter_fire")!;
    expect(switched.player.techniques.progress["starter_water"]).toBe(300);
    expect(switched.player.techniques.learningId).toBe("starter_fire");
  });
});

describe("equipped technique", () => {
  const withEquipped = () => {
    const s = start();
    return {
      ...s,
      player: {
        ...s.player,
        techniques: {
          learned: ["starter_fire"],
          equipped: "starter_fire",
          learningId: null,
          progress: {},
          ranks: {},
        },
      },
    };
  };

  it("raises the Qi rate", () => {
    expect(cultivationRate(withEquipped())).toBeCloseTo(1.15);
  });

  it("trains its element's mastery", () => {
    const { state } = simulate(withEquipped(), sec(3600));
    expect(state.player.elementalMastery.fire).toBeCloseTo(12); // 10 + 2 per hour
  });

  it("caps mastery at 100", () => {
    const s = withEquipped();
    const nearMax = {
      ...s,
      player: { ...s.player, elementalMastery: { ...s.player.elementalMastery, fire: 99.9 } },
    };
    expect(simulate(nearMax, sec(3600)).state.player.elementalMastery.fire).toBe(100);
  });
});

describe("equipTechnique", () => {
  it("refuses techniques you haven't learned", () => {
    expect(equipTechnique(start(), "starter_fire")).toBeNull();
  });
  it("allows unequipping", () => {
    expect(equipTechnique(start(), null)).not.toBeNull();
  });
});

describe("rank upgrades", () => {
  const learnedFire = () => {
    const s = start();
    return addItems(
      {
        ...s,
        player: {
          ...s.player,
          techniques: {
            learned: ["starter_fire"],
            equipped: "starter_fire",
            learningId: null,
            progress: {},
            ranks: {},
          },
        },
      },
      [
        { id: "spirit_stone", amount: 5 },
        { id: essenceId("fire"), amount: 1 },
      ],
    );
  };

  it("costs double in stones and add one essence per rank", () => {
    const def = techniqueDef("starter_fire");
    expect(upgradeCost(def, 1)).toEqual({ stones: 5, materialId: "essence_fire", materialCount: 1 });
    expect(upgradeCost(def, 3)).toEqual({ stones: 20, materialId: "essence_fire", materialCount: 3 });
    expect(upgradeCost(def, 5)).toBeNull();
  });

  it("pays the cost and raises the rank", () => {
    const after = upgradeTechnique(learnedFire(), "starter_fire")!;
    expect(after.player.techniques.ranks["starter_fire"]).toBe(2);
    expect(itemCount(after, "spirit_stone")).toBe(0);
    expect(itemCount(after, essenceId("fire"))).toBe(0);
  });

  it("is refused when you can't afford it", () => {
    const s = start();
    const poor = { ...learnedFire(), player: { ...learnedFire().player, inventory: {} } };
    expect(upgradeTechnique(poor, "starter_fire")).toBeNull();
    expect(upgradeTechnique(s, "starter_fire")).toBeNull();
  });

  it("raises the Qi rate: rank 2 = +18.75%", () => {
    const after = upgradeTechnique(learnedFire(), "starter_fire")!;
    expect(cultivationRate(after)).toBeCloseTo(1.1875);
  });
});