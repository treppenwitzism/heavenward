import { describe, expect, it } from "vitest";
import { elementModifier, maxHp, simulateBattle, type Combatant } from "./battle";
import { createRng } from "./rng";

const fighter = (name: string, power: number, element: Combatant["element"] = null): Combatant => ({
  name,
  power,
  element,
  moves: [{ name: "Strike", element }],
});

describe("elementModifier", () => {
  it("follows the overcoming cycle", () => {
    expect(elementModifier("wood", "earth")).toBe(1.25);
    expect(elementModifier("earth", "wood")).toBe(0.8);
    expect(elementModifier("wood", "fire")).toBe(1);
  });
  it("is neutral for other elements and neutral fighters", () => {
    expect(elementModifier("thunder", "wood")).toBe(1);
    expect(elementModifier(null, "wood")).toBe(1);
    expect(elementModifier("wood", null)).toBe(1);
  });
});

describe("simulateBattle", () => {
  it("is repeatable for a given seed", () => {
    const a = simulateBattle(fighter("A", 100), fighter("B", 100), createRng(9));
    const b = simulateBattle(fighter("A", 100), fighter("B", 100), createRng(9));
    expect(a).toEqual(b);
  });

  it("is won by a much stronger fighter", () => {
    const result = simulateBattle(fighter("You", 200), fighter("Foe", 100), createRng(1));
    expect(result.winner).toBe("player");
    expect(result.enemyHpLeft).toBe(0);
  });

  it("is lost to a much stronger enemy", () => {
    const result = simulateBattle(fighter("You", 100), fighter("Foe", 200), createRng(1));
    expect(result.winner).toBe("enemy");
    expect(result.playerHpLeft).toBe(0);
  });

  it("starts from the HP you carry in", () => {
    const result = simulateBattle(fighter("You", 100), fighter("Foe", 10), createRng(1), 500);
    expect(result.playerHpLeft).toBeLessThanOrEqual(500);
    expect(maxHp(100)).toBe(1000);
  });

  it("mentions element advantage in the log", () => {
    const result = simulateBattle(fighter("You", 100, "wood"), fighter("Foe", 100, "earth"), createRng(1));
    expect(result.log[0]).toContain("element advantage");
  });
});