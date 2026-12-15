import { describe, expect, it } from "vitest";
import { rollCharacter } from "./character";
import { CONFIG } from "./config";
import { SPIRIT_STONE } from "./definitions/items";
import { REGIONS } from "./definitions/sects";
import { addInjury } from "./effects";
import { addItems, itemCount } from "./inventory";
import { endRest, innCost, isResting, restBlockedReason, startRest } from "./rest";
import { createRng } from "./rng";
import { simulate } from "./simulate";
import { createInitialState } from "./state";
import { startTravel } from "./travel";
import type { GameState } from "./types";

const REGION = REGIONS[0].id;
const ABODE = `abode:${REGION}`;
const fresh = () => createInitialState(0, rollCharacter(createRng(7)));
const hurt = () => addInjury(fresh(), "moderate");
const standingAt = (s: GameState, id: string): GameState => ({
  ...s,
  player: { ...s.player, position: { region: REGION, x: 0, y: 0, at: id } },
});
const remaining = (s: GameState) =>
  s.player.effects.find((e) => e.id === "injury_moderate")!.remainingSeconds;

describe("resting", () => {
  it("needs an injury", () => {
    expect(restBlockedReason(fresh(), ABODE)).toBe("You are not hurt.");
  });

  it("rests at the Abode for free", () => {
    const rested = startRest(hurt(), ABODE)!;
    expect(isResting(rested.player)).toBe(true);
  });

  it("heals injuries faster while resting", () => {
    const rested = startRest(hurt(), ABODE)!;
    const normal = remaining(simulate(hurt(), 60_000).state);
    const faster = remaining(simulate(rested, 60_000).state);
    expect(faster).toBeCloseTo(1800 - 60 * CONFIG.restRecoveryFactor, 3);
    expect(faster).toBeLessThan(normal);
  });

  it("stops when you walk away", () => {
    const rested = startRest(hurt(), ABODE)!;
    const walking = startTravel(rested.player, { id: "x", region: REGION, x: 50, y: 50 }, 0, 100);
    expect(isResting(walking)).toBe(false);
  });

  it("can be ended", () => {
    const rested = startRest(hurt(), ABODE)!;
    expect(isResting(endRest(rested)!.player)).toBe(false);
  });

  it("only works where you stand", () => {
    expect(restBlockedReason(hurt(), "abode:southern_wilds")).toBe("You are not here.");
    const inCave = standingAt(hurt(), "place:echoing_cave");
    expect(restBlockedReason(inCave, "place:echoing_cave")).toBe("You cannot rest here.");
  });

  it("an inn costs stones", () => {
    const inn = standingAt(hurt(), "place:willow_ford");
    expect(restBlockedReason(inn, "place:willow_ford")).toContain("inn");

    const rich = addItems(inn, [{ id: SPIRIT_STONE, amount: 1000 }]);
    const before = itemCount(rich, SPIRIT_STONE);
    const rested = startRest(rich, "place:willow_ford")!;
    expect(itemCount(rested, SPIRIT_STONE)).toBe(before - innCost(rich));
    expect(isResting(rested.player)).toBe(true);
  });
});