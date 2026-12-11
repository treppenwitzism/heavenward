import { inheritanceDef } from "../game/definitions/inheritance";
import { bossRaidDef } from "../game/definitions/raids";
import { regionName } from "../game/definitions/sects";
import { realmBlockedReason } from "../game/inheritance";
import type { MapLocation } from "../game/map";
import { raidBlockedReason, type RaidTarget } from "../game/raids";
import type { GameState } from "../game/types";

interface Props {
  state: GameState;
  location: MapLocation;
  onBattle: (target: RaidTarget) => void;
  onOpenSects: () => void;
  onClose: () => void;
}

export function LocationPanel({ state, location, onBattle, onOpenSects, onClose }: Props) {
  const { kind, ref } = location;
  const member = state.player.sects.membership?.sectId === ref;

  return (
    <section className="panel">
      <h2>{location.name}</h2>
      <p>{regionName(location.region)}</p>

      {kind === "abode" && <p>This is your Abode. It is where you cultivate.</p>}

      {kind === "sect" && (
        <>
          {member && <p>You are a member of this sect.</p>}
          <button onClick={onOpenSects}>Visit the sect</button>
        </>
      )}

      {kind === "boss" && (
        <>
          <p>{bossRaidDef(ref).name} waits here. You cannot flee this fight.</p>
          {raidBlockedReason(state, { kind: "boss", id: ref }) ? (
            <p className="blocked">{raidBlockedReason(state, { kind: "boss", id: ref })}</p>
          ) : (
            <button onClick={() => onBattle({ kind: "boss", id: ref })}>Challenge</button>
          )}
        </>
      )}

      {kind === "realm" && (
        <>
          <p>{inheritanceDef(ref).intro}</p>
          {realmBlockedReason(state, ref) ? (
            <p className="blocked">{realmBlockedReason(state, ref)}</p>
          ) : (
            <>
              <p>Choose one trial. You cannot flee, and the path you leave is lost for good.</p>
              {inheritanceDef(ref).paths.map((path) => (
                <p key={path.id}>
                  <button onClick={() => onBattle({ kind: "realm", id: ref, path: path.id })}>{path.label}</button>{" "}
                  {path.text}
                </p>
              ))}
            </>
          )}
        </>
      )}

      <button onClick={onClose}>Close</button>
    </section>
  );
}