import { describe, expect, it } from "vitest";
import {
    advanceTravel,
    currentPoint,
    isAt,
    positionOf,
    startTravel,
    travelDistance,
    travelSeconds,
} from "./travel";
import { REGIONS } from "./definitions/sects";
import type { Walker } from "./travel";

const R = REGIONS[0].id;
const dest = { id: "sect:test", region: R, x: 60, y: 40 };
const none: Walker = {};

describe("travel time", () => {
    it("a longer walk takes longer", () => {
        expect(travelSeconds(40, 100)).toBeGreaterThan(travelSeconds(10, 100));
    });

    it("higher Qinggong walks faster", () => {
        expect(travelSeconds(40, 100 * 8)).toBeLessThan(travelSeconds(40, 100));
    });

    it("stays inside the min and max", () => {
        expect(travelSeconds(0.1, 1e9)).toBeGreaterThanOrEqual(1.5);
        expect(travelSeconds(1000, 1)).toBeLessThanOrEqual(8);
    });

    it("vertical percent counts for less than horizontal", () => {
        const a = { x: 0, y: 0 };
        expect(travelDistance(a, { x: 0, y: 50 })).toBeLessThan(travelDistance(a, { x: 50, y: 0 }));
    });
});

describe("walking", () => {
    it("starts at the Abode by default", () => {
        expect(positionOf({}).at).toBe(`abode:${R}`);
        expect(isAt({}, `abode:${R}`)).toBe(true);
    });

    it("schedules the arrival from the clock", () => {
        const p = startTravel(none, dest, 1000, 100);
        expect(p.travel).toBeDefined();
        expect(p.travel!.arrivesAt).toBeGreaterThan(1000);
        expect(isAt(p, `abode:${R}`)).toBe(false);
    });

    it("is halfway at half the time", () => {
        const p = startTravel(none, dest, 0, 100);
        const half = p.travel!.arrivesAt / 2;
        const pt = currentPoint(p, half);
        const from = p.travel!.from;
        expect(pt.x).toBeCloseTo((from.x + dest.x) / 2);
        expect(pt.y).toBeCloseTo((from.y + dest.y) / 2);
    });

    it("keeps walking until the time is up, then arrives", () => {
        const p = startTravel(none, dest, 0, 100);
        const t = p.travel!.arrivesAt;
        expect(advanceTravel(p, t - 1).travel).toBeDefined();
        const done = advanceTravel(p, t);
        expect(done.travel).toBeUndefined();
        expect(isAt(done, "sect:test")).toBe(true);
        expect(done.position).toMatchObject({ x: 60, y: 40 });
    });

    it("redirecting mid-walk starts from where you are", () => {
        const p = startTravel(none, dest, 0, 100);
        const mid = p.travel!.arrivesAt / 2;
        const here = currentPoint(p, mid);
        const again = startTravel(p, { id: "boss:x", region: R, x: 10, y: 10 }, mid, 100);
        expect(again.travel!.from.x).toBeCloseTo(here.x);
        expect(again.travel!.toId).toBe("boss:x");
    });

    it("refuses a walk into another region", () => {
        const p = startTravel(none, { ...dest, region: "elsewhere" }, 0, 100);
        expect(p.travel).toBeUndefined();
    });
});