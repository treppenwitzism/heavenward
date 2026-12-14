import { CONFIG } from "./config";
import { ABODE_SPOT, SPOTS } from "./definitions/map";
import { REGIONS } from "./definitions/sects";
import type { MapPosition, TravelState } from "./types";

export interface Walker {
    position?: MapPosition;
    travel?: TravelState;
}

export interface Destination {
    id: string | null;
    region: string;
    x: number;
    y: number;
}

export function abodeId(region: string): string {
    return `abode:${region}`;
}

export function positionOf(player: Walker): MapPosition {
    if (player.position) return player.position;
    const region = REGIONS[0].id;
    const spot = SPOTS[abodeId(region)] ?? ABODE_SPOT;
    return { region, x: spot.x, y: spot.y, at: abodeId(region) };
}

export function travelDistance(a: { x: number; y: number }, b: { x: number; y: number }): number {
    return Math.hypot(b.x - a.x, b.y - a.y);
}

export function travelSeconds(distance: number, qinggong: number): number {
    const speed =
        CONFIG.travelPixelsPerSecond *
        Math.pow(Math.max(qinggong, 1) / CONFIG.travelBaseQinggong, CONFIG.travelSpeedExponent);
    const seconds = distance / speed;
    return Math.min(CONFIG.travelMaxSeconds, Math.max(CONFIG.travelMinSeconds, seconds));
}

export function currentPoint(player: Walker, now: number): { x: number; y: number } {
    const t = player.travel;
    if (!t) {
        const p = positionOf(player);
        return { x: p.x, y: p.y };
    }
    const span = t.arrivesAt - t.startedAt;
    const k = span <= 0 ? 1 : Math.min(1, Math.max(0, (now - t.startedAt) / span));
    return {
        x: t.from.x + (t.to.x - t.from.x) * k,
        y: t.from.y + (t.to.y - t.from.y) * k,
    };
}

export function isTravelling(player: Walker): boolean {
    return !!player.travel;
}

export function isAt(player: Walker, locationId: string): boolean {
    return !player.travel && positionOf(player).at === locationId;
}

export function startTravel<T extends Walker>(
    player: T,
    to: Destination,
    now: number,
    qinggong: number,
): T {
    const here = positionOf(player);
    if (to.region !== here.region) return player;
    const from = currentPoint(player, now);
    const seconds = travelSeconds(travelDistance(from, to), qinggong);
    return {
        ...player,
        travel: {
            region: to.region,
            from,
            to: { x: to.x, y: to.y },
            toId: to.id,
            startedAt: now,
            arrivesAt: now + seconds * 1000,
        },
    };
}

export function advanceTravel<T extends Walker>(player: T, now: number): T {
    const t = player.travel;
    if (!t || now < t.arrivesAt) return player;
    return {
        ...player,
        position: { region: t.region, x: t.to.x, y: t.to.y, at: t.toId },
        travel: undefined,
    };
}