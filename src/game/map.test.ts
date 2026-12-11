import { describe, expect, it } from "vitest";
import { BOSS_REGION, MAP_HEIGHT, MAP_WIDTH, REALM_REGION } from "./definitions/map";
import { INHERITANCE_REALMS } from "./definitions/inheritance";
import { BOSS_RAIDS } from "./definitions/raids";
import { REGIONS, SECTS } from "./definitions/sects";
import { discoverRealm } from "./inheritance";
import { visibleLocations } from "./map";
import { unlockRaid } from "./raids";
import { discoverSects } from "./sects";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";
import type { GameState } from "./types";

const base = () => createInitialState(0, TEST_CHARACTER);

describe("region map", () => {
  it("always shows your Abode", () => {
    for (const r of REGIONS) {
      expect(visibleLocations(base(), r.id).some((l) => l.kind === "abode")).toBe(true);
    }
  });

  it("shows a sect only once it is known, and only in its own region", () => {
    const sect = SECTS.find((s) => !base().player.sects.known.includes(s.id))!;
    expect(visibleLocations(base(), sect.region).some((l) => l.ref === sect.id)).toBe(false);

    const known = discoverSects(base(), [sect.id]);
    expect(visibleLocations(known, sect.region).some((l) => l.ref === sect.id)).toBe(true);
    for (const r of REGIONS.filter((r) => r.id !== sect.region)) {
      expect(visibleLocations(known, r.id).some((l) => l.ref === sect.id)).toBe(false);
    }
  });

  it("shows a boss once its raid is unlocked", () => {
    const id = "crimson_ridge_chief";
    expect(visibleLocations(base(), BOSS_REGION[id]).some((l) => l.ref === id)).toBe(false);
    const s = unlockRaid(base(), id)!;
    expect(visibleLocations(s, BOSS_REGION[id]).some((l) => l.ref === id)).toBe(true);
  });

  it("shows an inheritance realm once found", () => {
    const id = INHERITANCE_REALMS[0].id;
    const s = discoverRealm(base(), id);
    expect(visibleLocations(s, REALM_REGION[id]).some((l) => l.ref === id)).toBe(true);
  });

  it("gives every boss and realm a region", () => {
    for (const b of BOSS_RAIDS) expect(BOSS_REGION[b.id]).toBeDefined();
    for (const r of INHERITANCE_REALMS) expect(REALM_REGION[r.id]).toBeDefined();
  });

  it("keeps every location on the map with a unique id", () => {
    let everything: GameState = discoverSects(base(), SECTS.map((s) => s.id));
    for (const b of BOSS_RAIDS) everything = unlockRaid(everything, b.id) ?? everything;
    for (const r of INHERITANCE_REALMS) everything = discoverRealm(everything, r.id);

    for (const region of REGIONS) {
      const locations = visibleLocations(everything, region.id);
      expect(new Set(locations.map((l) => l.id)).size).toBe(locations.length);
      for (const l of locations) {
        expect(l.x).toBeGreaterThanOrEqual(0);
        expect(l.x).toBeLessThanOrEqual(MAP_WIDTH);
        expect(l.y).toBeGreaterThanOrEqual(0);
        expect(l.y).toBeLessThanOrEqual(MAP_HEIGHT);
      }
    }
  });
});