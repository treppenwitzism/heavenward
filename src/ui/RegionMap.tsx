import { useState, type CSSProperties, type MouseEvent } from "react";
import { MAP_HEIGHT, MAP_WIDTH, type LocationKind } from "../game/definitions/map";
import { REGIONS } from "../game/definitions/sects";
import type { MapLocation } from "../game/map";
import { isAt, positionOf, type Destination, type Walker } from "../game/travel";
import markerSheet from "../assets/ui/map_marker.png";
import labelNormal from "../assets/ui/map_label.png";
import labelHover from "../assets/ui/map_label_hover.png";
import charSheet from "../assets/map/char_marker.png";
import destSheet from "../assets/map/dest_marker.png";

const LETTER: Record<LocationKind, string> = {
  sect: "S", boss: "B", realm: "R", abode: "A",
  village: "V", cave: "C", ruin: "U", shrine: "H",
};

const GLYPH_FILE: Partial<Record<LocationKind, string>> = { shrine: "sect" };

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
  walker: Walker;
  onSelect: (id: string) => void;
  onRegion: (id: string) => void;
  onTravel: (to: Destination) => void;
  onDevReveal: () => void;
  onDevTeleport: (regionId: string) => void;
}

const pctX = (x: number) => `${(x / MAP_WIDTH) * 100}%`;
const pctY = (y: number) => `${(y / MAP_HEIGHT) * 100}%`;

export function RegionMap({
  locations,
  regionId,
  selectedId,
  walker,
  onSelect,
  onRegion,
  onTravel,
  onDevReveal,
  onDevTeleport,
}: Props) {
  // Dev only
  const [placed, setPlaced] = useState<Record<string, { x: number; y: number }>>({});

  const pos = positionOf(walker);
  const here = pos.region === regionId;
  const travel = walker.travel && walker.travel.region === regionId ? walker.travel : null;
  const charAt = travel ? travel.to : pos;
  const seconds = travel ? (travel.arrivesAt - travel.startedAt) / 1000 : 0;
  const facingLeft = !!travel && travel.to.x < travel.from.x;

  function walkTo(to: Destination) {
    if (here) onTravel(to);
  }

  function clickGround(e: MouseEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * MAP_WIDTH);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * MAP_HEIGHT);
    if (import.meta.env.DEV && e.shiftKey && selectedId) {
      setPlaced((p) => ({ ...p, [selectedId]: { x, y } }));
      return;
    }
    walkTo({ id: null, region: regionId, x, y });
  }

  const art = regionArt[`../assets/map/region_${regionId}.png`];
  const layerStyle = {
    "--marker-sheet": `url(${markerSheet})`,
    "--label": `url(${labelNormal})`,
    "--label-hover": `url(${labelHover})`,
    "--char-sheet": `url(${charSheet})`,
    "--dest-sheet": `url(${destSheet})`,
  } as CSSProperties;

  return (
    <div className="map-layer" style={layerStyle}>
      <div className="map-regions">
        {REGIONS.map((r) => (
          <button key={r.id} disabled={r.id === regionId} onClick={() => onRegion(r.id)}>
            {r.name}
          </button>
        ))}
        {import.meta.env.DEV && (
          <>
            <button className="dev" onClick={onDevReveal}>
              Reveal all (dev)
            </button>
            <button className="dev" disabled={here} onClick={() => onDevTeleport(regionId)}>
              Move here (dev)
            </button>
          </>
        )}
      </div>
      <div
        className="map-canvas"
        onClick={clickGround}
        style={art ? { backgroundImage: `url(${art})` } : undefined}
      >
        {locations.map((loc) => {
          const at = placed[loc.id] ?? loc;
          const glyph = glyphs[`../assets/icons/map/${loc.ruined ? "ruin" : (GLYPH_FILE[loc.kind] ?? loc.kind)}.png`];
          <span className="map-glyph-text">{loc.ruined ? "U" : LETTER[loc.kind]}</span>
          return (
            <button
              key={loc.id}
              className={`map-marker tone-${loc.tone}${loc.id === selectedId ? " selected" : ""}`}
              style={{ left: pctX(at.x), top: pctY(at.y) }}
              onClick={() => {
                onSelect(loc.id);
                if (!isAt(walker, loc.id)) {
                  walkTo({ id: loc.id, region: loc.region, x: at.x, y: at.y });
                }
              }}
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

        {here && travel && (
          <span className="dest-marker" style={{ left: pctX(travel.to.x), top: pctY(travel.to.y) }} />
        )}
        {here && (
          <span
            className={`char-marker${travel ? " walking" : ""}${facingLeft ? " left" : ""}`}
            style={{
              left: pctX(charAt.x),
              top: pctY(charAt.y),
              transitionDuration: `${seconds}s`,
            }}
          />
        )}
      </div>
      {
        import.meta.env.DEV && (
          <textarea
            className="map-dev-output"
            readOnly
            rows={Math.max(2, Object.keys(placed).length + 1)}
            placeholder="Dev: select a marker, then Shift+click the map to move it. Lines to paste into SPOTS appear here."
            value={Object.entries(placed)
              .map(([id, p]) => `  "${id}": { x: ${p.x}, y: ${p.y} },`)
              .join("\n")}
          />
        )
      }
    </div >
  );
}