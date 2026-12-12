import { useState, type CSSProperties, type MouseEvent } from "react";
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
  // Dev only
  const [placed, setPlaced] = useState<Record<string, { x: number; y: number }>>({});

  function placeSelected(e: MouseEvent<HTMLDivElement>) {
    if (!import.meta.env.DEV || !selectedId || e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setPlaced((p) => ({
      ...p,
      [selectedId]: {
        x: Math.round(((e.clientX - rect.left) / rect.width) * MAP_WIDTH),
        y: Math.round(((e.clientY - rect.top) / rect.height) * MAP_HEIGHT),
      },
    }));
  }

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
      <div
        className="map-canvas"
        onClick={placeSelected}
        style={art ? { backgroundImage: `url(${art})` } : undefined}
      >
        {locations.map((loc) => {
          const at = placed[loc.id] ?? loc;
          const glyph = glyphs[`../assets/icons/map/${loc.kind}.png`];
          return (
            <button
              key={loc.id}
              className={`map-marker tone-${loc.tone}${loc.id === selectedId ? " selected" : ""}`}
              style={{ left: `${(at.x / MAP_WIDTH) * 100}%`, top: `${(at.y / MAP_HEIGHT) * 100}%` }}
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
      {import.meta.env.DEV && (
        <textarea
          className="map-dev-output"
          readOnly
          rows={Math.max(2, Object.keys(placed).length + 1)}
          placeholder="Dev: select a marker, then click the map to move it. Lines to paste into SPOTS appear here."
          value={Object.entries(placed)
            .map(([id, p]) => `  "${id}": { x: ${p.x}, y: ${p.y} },`)
            .join("\n")}
        />
      )}
    </div>
  );
}