import type { CSSProperties } from "react";
import { MAP_HEIGHT, MAP_WIDTH, type LocationKind } from "../game/definitions/map";
import { REGIONS } from "../game/definitions/sects";
import type { MapLocation } from "../game/map";
import markerSheet from "../assets/ui/map_marker.png";
import labelNormal from "../assets/ui/map_label.png";
import labelHover from "../assets/ui/map_label_hover.png";

const LETTER: Record<LocationKind, string> = { sect: "S", boss: "B", realm: "R", abode: "A" };

const regionArt = import.meta.glob("../assets/map/region_*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const glyphs = import.meta.glob("../assets/icons/map/*.png", {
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
  const layerStyle = {
    "--marker-sheet": `url(${markerSheet})`,
    "--label": `url(${labelNormal})`,
    "--label-hover": `url(${labelHover})`,
  } as CSSProperties;

  return (
    <div className="map-layer" style={layerStyle}>
      <div className="map-regions">
        {REGIONS.map((r) => (
          <button key={r.id} disabled={r.id === regionId} onClick={() => onRegion(r.id)}>
            {r.name}
          </button>
        ))}
      </div>
      <div className="map-canvas" style={art ? { backgroundImage: `url(${art})` } : undefined}>
        {locations.map((loc) => {
          const glyph = glyphs[`../assets/icons/map/${loc.kind}.png`];
          return (
            <button
              key={loc.id}
              className={`map-marker tone-${loc.tone}${loc.id === selectedId ? " selected" : ""}`}
              style={{ left: `${(loc.x / MAP_WIDTH) * 100}%`, top: `${(loc.y / MAP_HEIGHT) * 100}%` }}
              onClick={() => onSelect(loc.id)}
            >
              <span className="map-diamond" />
              {glyph ? (
                <img className="map-glyph" src={glyph} alt="" />
              ) : (
                <span className="map-glyph-text">{LETTER[loc.kind]}</span>
              )}
              <span className="map-label">{loc.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}