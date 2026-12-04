import { describe, expect, it } from "vitest";
import { equipItem } from "./equipment";
import { addItems } from "./inventory";
import { powerLevel, realmPower } from "./power";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";

const start = () => createInitialState(0, TEST_CHARACTER);

describe("realmPower", () => {
  it("follows the GDD baseline plus a step per stage", () => {
    expect(realmPower(0, 0)).toBe(100);
    expect(realmPower(0, 8)).toBeCloseTo(180);
    expect(realmPower(1, 0)).toBe(800);
    expect(realmPower(2, 3)).toBeCloseTo(8320); 
  });
});

describe("powerLevel", () => {
  it("equals Realm Power with no arts or equipment", () => {
    expect(powerLevel(start()).total).toBe(100);
  });

  it("adds combat arts and equipment together", () => {
    const withSword = equipItem(addItems(start(), [{ id: "iron_sword", amount: 1 }]), "iron_sword")!;
    const armed = {
      ...withSword,
      player: {
        ...withSword.player,
        external: {
          learned: ["basic_sword"],
          equipped: ["basic_sword"],
          learningId: null,
          progress: {},
        },
      },
    };
    const power = powerLevel(armed);
    expect(power.techniqueBonus).toBeCloseTo(0.1);
    expect(power.equipmentBonus).toBeCloseTo(0.06);
    expect(power.total).toBeCloseTo(116); 
  });
});