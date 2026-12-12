import { INHERITANCE_REALMS, inheritanceDef } from "./definitions/inheritance";
import {
  ABODE_SPOT,
  BOSS_REGION,
  REALM_REGION,
  SPOTS,
  gridSpot,
  type LocationKind,
  type MarkerTone,
} from "./definitions/map";
import { BOSS_RAIDS, bossRaidDef } from "./definitions/raids";
import { SECTS, sectDef } from "./definitions/sects";
import { inheritanceOf } from "./inheritance";
import type { GameState } from "./types";

export interface MapLocation {
  id: string;     // "<kind>:<ref>"
  ref: string;
  kind: LocationKind;
  tone: MarkerTone;
  region: string;
  name: string;
  x: number;
  y: number;
}

type Candidate = Omit<MapLocation, "x" | "y">;

function candidates(regionId: string): Candidate[] {
  const list: Candidate[] = [];
  for (const s of SECTS.filter((s) => s.region === regionId)) {
    list.push({ id: `sect:${s.id}`, ref: s.id, kind: "sect", tone: "peaceful", region: regionId, name: sectDef(s.id).name });
  }
  for (const b of BOSS_RAIDS.filter((b) => BOSS_REGION[b.id] === regionId)) {
    list.push({ id: `boss:${b.id}`, ref: b.id, kind: "boss", tone: "hostile", region: regionId, name: bossRaidDef(b.id).name });
  }
  for (const r of INHERITANCE_REALMS.filter((r) => REALM_REGION[r.id] === regionId)) {
    list.push({ id: `realm:${r.id}`, ref: r.id, kind: "realm", tone: "special", region: regionId, name: inheritanceDef(r.id).name });
  }
  return list;
}

function isVisible(state: GameState, loc: Candidate): boolean {
  switch (loc.kind) {
    case "sect":
      return state.player.sects.known.includes(loc.ref);
    case "boss":
      return state.player.raids.unlocked.includes(loc.ref);
    case "realm": {
      const inheritance = inheritanceOf(state.player);
      return inheritance.found.includes(loc.ref) && !inheritance.cleared.includes(loc.ref);
    }
    case "abode":
      return true;
  }
}

export function visibleLocations(state: GameState, regionId: string): MapLocation[] {
  const placed: MapLocation[] = candidates(regionId).map((c, i) => ({ ...c, ...(SPOTS[c.id] ?? gridSpot(i)) }));
  const abodeId = `abode:${regionId}`;
  const abode: MapLocation = {
    id: abodeId,
    ref: regionId,
    kind: "abode",
    tone: "peaceful",
    region: regionId,
    name: "Your Abode",
    ...(SPOTS[abodeId] ?? ABODE_SPOT),
  };
  return [abode, ...placed.filter((l) => isVisible(state, l))];
}