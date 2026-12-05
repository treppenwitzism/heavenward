import { describe, expect, it } from "vitest";
import { createRng } from "./rng";
import { elementModifier, maxHp, simulateBattle, type BattleResult, type Combatant } from "./battle";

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
    const firstAttack = result.events.find((e) => e.kind === "attack");
    expect(firstAttack?.text).toContain("element advantage");
  });

  it("records both HP values with every event", () => {
    const result = simulateBattle(fighter("You", 100), fighter("Foe", 100), createRng(3));
    for (const e of result.events) {
      expect(e.playerHp).toBeGreaterThanOrEqual(0);
      expect(e.playerHp).toBeLessThanOrEqual(e.playerHpMax);
      expect(e.enemyHp).toBeGreaterThanOrEqual(0);
      expect(e.enemyHp).toBeLessThanOrEqual(e.enemyHpMax);
    }
    expect(result.events[result.events.length - 1].kind).toBe("result");
  });

});

describe("boss dialogue", () => {
  const dialogue = { start: "S", at75: "75", at50: "50", at25: "25", defeat: "D" };
  const boss: Combatant = { ...fighter("Boss", 100), dialogue };
  const lines = (r: BattleResult) =>
    r.events.filter((e) => e.kind === "dialogue").map((e) => e.text);

  it("speaks at the start, at 75%, 50%, 25% and on defeat", () => {
    const result = simulateBattle(fighter("You", 200), boss, createRng(1));
    expect(lines(result)).toEqual(["S", "75", "50", "25", "D"]);
  });

  it("skips thresholds when one blow kills", () => {
    const result = simulateBattle(fighter("You", 1000), { ...boss, power: 10 }, createRng(1));
    expect(lines(result)).toEqual(["S", "D"]);
  });

  it("does not speak the defeat line when the boss wins", () => {
    const result = simulateBattle(fighter("You", 100), { ...boss, power: 200 }, createRng(1));
    expect(lines(result)[0]).toBe("S");
    expect(lines(result)).not.toContain("D");
  });

  it("attributes lines to the speaker", () => {
    const result = simulateBattle(fighter("You", 200), boss, createRng(1));
    const first = result.events.find((e) => e.kind === "dialogue");
    expect(first?.speaker).toBe("Boss");
  });
});