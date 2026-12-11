import { REGIONS } from "../game/definitions/sects";
import type { MapLocation } from "../game/map";
import { MAP_HEIGHT, MAP_WIDTH, type LocationKind } from "../game/definitions/map";

const GLYPH: Record<LocationKind, string> = { sect: "S", boss: "B", realm: "R", abode: "A" };

const regionArt = import.meta.glob("../assets/map/region_*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

interface Props {
  locations: MapLocation[];
  regionId: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRegion: (id: string) => void;
}

export function RegionMap({ locations, regionId, selectedId, onSelect, onRegion }: Props) {
  const art = regionArt[`../assets/map/region_${regionId}.png`];

  return (
    <div className="map-layer">
      <div className="map-regions">
        {REGIONS.map((r) => (
          <button key={r.id} disabled={r.id === regionId} onClick={() => onRegion(r.id)}>
            {r.name}
          </button>
        ))}
      </div>
      <div className="map-canvas" style={art ? { backgroundImage: `url(${art})` } : undefined}>
        {locations.map((loc) => (
          <button
            key={loc.id}
            className={`map-marker tone-${loc.tone}${loc.id === selectedId ? " selected" : ""}`}
            style={{ left: `${(loc.x / MAP_WIDTH) * 100}%`, top: `${(loc.y / MAP_HEIGHT) * 100}%` }}
            onClick={() => onSelect(loc.id)}
          >
            <span className="map-diamond" />
            <span className="map-glyph">{GLYPH[loc.kind]}</span>
            <span className="map-label">{loc.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}