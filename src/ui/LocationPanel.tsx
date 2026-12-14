import { inheritanceDef } from "../game/definitions/inheritance";
import { bossRaidDef } from "../game/definitions/raids";
import { realmBlockedReason } from "../game/inheritance";
import type { MapLocation } from "../game/map";
import { raidBlockedReason, type RaidTarget } from "../game/raids";
import { isAt, positionOf } from "../game/travel";
import type { GameState } from "../game/types";
import { SECT_RANKS, regionName, sectDef } from "../game/definitions/sects";
import { sparBlockedReason, sparWins } from "../game/spar";
import { SPIRIT_STONE } from "../game/definitions/items";
import { itemCount } from "../game/inventory";
import {
  joinBlockedReason,
  sectAbodeBonus,
  tradeBlockedReason,
  tradePrice,
} from "../game/sects";
import { ItemLabel } from "./Labels";

interface Props {
  state: GameState;
  location: MapLocation;
  onBattle: (target: RaidTarget) => void;
  onOpenSects: () => void;
  onJoin: (sectId: string) => void;
  onLeave: () => void;
  onClose: () => void;
  onTrade: (sectId: string, index: number) => void;
  onSetAbode: () => void;
  onClearAbode: () => void;
}

export function LocationPanel({ state, location, onBattle, onOpenSects, onJoin, onLeave, onClose, onTrade, onSetAbode, onClearAbode }: Props) {
  const { kind, ref } = location;
  const member = state.player.sects.membership?.sectId === ref;
  const here = isAt(state.player, location.id);
  const walkingHere = state.player.travel?.toId === location.id;
  const otherRegion = positionOf(state.player).region !== location.region;

  return (
    <section className="panel">
      <h2>{location.name}</h2>
      <p>{regionName(location.region)}</p>

      {kind === "abode" && <p>This is your Abode. It is where you cultivate.</p>}
      {kind === "sect" && <p>{sectDef(ref).description}</p>}
      {kind === "sect" && member && <p>You are a member of this sect.</p>}
      {kind === "boss" && <p>{bossRaidDef(ref).name} waits here. You cannot flee this fight.</p>}
      {kind === "realm" && <p>{inheritanceDef(ref).intro}</p>}

      {!here && (
        <p className="blocked">
          {otherRegion
            ? "You are in another region."
            : walkingHere
              ? "You are on your way…"
              : "You are not here. Click the location on the map to walk there."}
        </p>
      )}

      {here && kind === "sect" && (
        <>
          {member ? (
            <>
              <button onClick={onOpenSects}>Open Sects tab</button>{" "}
              <button
                onClick={() => {
                  if (window.confirm("Leave the sect? You forfeit all contribution points and your rank.")) {
                    onLeave();
                  }
                }}
              >
                Leave sect
              </button>
              {state.player.sects.abodeSectId === ref ? (
                <>
                  <p>
                    This sect is your Abode: +{(sectAbodeBonus(state) * 100).toFixed(1)}% cultivation.
                  </p>
                  <button onClick={onClearAbode}>Return to your own Abode</button>
                </>
              ) : (
                <p>
                  <button onClick={onSetAbode}>Use as Abode</button>
                </p>
              )}
            </>
          ) : joinBlockedReason(state, ref) ? (
            <p className="blocked">{joinBlockedReason(state, ref)}</p>
          ) : (
            <button onClick={() => onJoin(ref)}>Join</button>
          )}
        </>
      )}

      {here && kind === "sect" && (
        <>
          <h3>{member ? "Spar with disciples" : "Spar"}</h3>
          {SECT_RANKS.map((rank, i) => {
            const blocked = sparBlockedReason(state, ref, i);
            return (
              <p key={rank.id}>
                <button
                  disabled={blocked !== null}
                  onClick={() =>
                    onBattle({
                      kind: "spar",
                      sectId: ref,
                      rank: i,
                      seed: Math.floor(Math.random() * 2 ** 31),
                    })
                  }
                >
                  {rank.name}
                </button>{" "}
                <span className="hp-note">{blocked ?? `Wins: ${sparWins(state, ref, i)}`}</span>
              </p>
            );
          })}
        </>
      )}

      {here && kind === "sect" && !member && (
        <>
          <h3>Trade</h3>
          <p className="hp-note">
            Outsider prices, paid in spirit stones ({itemCount(state, SPIRIT_STONE)} on hand).
          </p>
          {sectDef(ref).shop.map((entry, index) => {
            if (entry.minRank > 0) return null;
            const blocked = tradeBlockedReason(state, ref, index);
            return (
              <p key={index}>
                <ItemLabel id={entry.itemId} amount={entry.amount} /> — {tradePrice(entry)} stones{" "}
                <button disabled={blocked !== null} onClick={() => onTrade(ref, index)}>
                  Buy
                </button>
                {blocked && <span className="hp-note"> {blocked}</span>}
              </p>
            );
          })}
        </>
      )}

      {here && kind === "abode" && state.player.sects.abodeSectId && (
        <>
          <p>You currently cultivate at {sectDef(state.player.sects.abodeSectId).name}.</p>
          <button onClick={onClearAbode}>Make this your Abode again</button>
        </>
      )}

      {here && kind === "boss" && (
        <>
          {raidBlockedReason(state, { kind: "boss", id: ref }) ? (
            <p className="blocked">{raidBlockedReason(state, { kind: "boss", id: ref })}</p>
          ) : (
            <button onClick={() => onBattle({ kind: "boss", id: ref })}>Challenge</button>
          )}
        </>
      )}

      {here && kind === "realm" && (
        <>
          {realmBlockedReason(state, ref) ? (
            <p className="blocked">{realmBlockedReason(state, ref)}</p>
          ) : (
            <>
              <p>Choose one trial. You cannot flee, and the path you leave is lost for good.</p>
              {inheritanceDef(ref).paths.map((path) => (
                <p key={path.id}>
                  <button onClick={() => onBattle({ kind: "realm", id: ref, path: path.id })}>
                    {path.label}
                  </button>{" "}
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