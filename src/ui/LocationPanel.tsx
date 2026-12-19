import { CONFIG } from "../game/config";
import { SPIRIT_STONE } from "../game/definitions/items";
import { inheritanceDef } from "../game/definitions/inheritance";
import { VILLAGE_GOODS, placeDef } from "../game/definitions/places";
import { bossRaidDef } from "../game/definitions/raids";
import { SECT_RANKS, regionName, sectDef } from "../game/definitions/sects";
import { itemCount } from "../game/inventory";
import { realmBlockedReason, studyBlockedReason, studyHint, studyStatus } from "../game/inheritance";
import type { MapLocation } from "../game/map";
import {
  boardBlockedReason,
  placesOf,
  rumourBlockedReason,
  rumourCost,
  villageBlockedReason,
} from "../game/places";
import { raidBlockedReason, type RaidTarget } from "../game/raids";
import { innCost, isAbodeSpot, isResting, restBlockedReason } from "../game/rest";
import {
  joinBlockedReason,
  sectAbodeBonus,
  tradeBlockedReason,
  tradePrice,
  eliminateBlockedReason,
  isEliminated
} from "../game/sects";
import { sparBlockedReason, sparWins } from "../game/spar";
import { isAt, positionOf } from "../game/travel";
import type { GameState } from "../game/types";
import { ItemLabel } from "./Labels";
import {
  PLACE_ACTIONS,
  PLACE_ACTION_LABELS,
  offeringCost,
  placeActionBlockedReason,
  type PlaceAction,
} from "../game/placeActions";
import {
  bribeBlockedReason,
  bribeCost,
  parleyBlockedReason,
  parleyChance,
  parleyOf,
} from "../game/parley";
import { eliminationRounds } from "../game/eliminate";

interface Props {
  state: GameState;
  location: MapLocation;
  onBattle: (target: RaidTarget) => void;
  onOpenSects: () => void;
  onJoin: (sectId: string) => void;
  onLeave: () => void;
  onTrade: (sectId: string, index: number) => void;
  onSetAbode: () => void;
  onClearAbode: () => void;
  onVillageBuy: (index: number) => void;
  onRumour: () => void;
  onBoard: () => void;
  onRest: (locationId: string) => void;
  onStopRest: () => void;
  onClose: () => void;
  onVisit: (placeId: string, action: PlaceAction) => void;
  onParley: (bossId: string) => void;
  onBribe: (bossId: string) => void;
  onStudy: (realmId: string) => void;
  onDevEliminate: (sectId: string) => void;
}

export function LocationPanel({
  state,
  location,
  onBattle,
  onOpenSects,
  onJoin,
  onLeave,
  onTrade,
  onSetAbode,
  onClearAbode,
  onVillageBuy,
  onRumour,
  onBoard,
  onRest,
  onStopRest,
  onClose,
  onVisit,
  onParley,
  onBribe,
  onStudy,
  onDevEliminate,
}: Props) {
  const { kind, ref } = location;
  const member = state.player.sects.membership?.sectId === ref;
  const here = isAt(state.player, location.id);
  const walkingHere = state.player.travel?.toId === location.id;
  const otherRegion = positionOf(state.player).region !== location.region;
  const isPlace = kind === "village" || kind === "cave" || kind === "ruin" || kind === "shrine";

  const restable = here && (isAbodeSpot(state, location.id) || kind === "village");
  const resting = restable && isResting(state.player);
  const restBlocked = restable && !resting ? restBlockedReason(state, location.id) : null;

  const { raids } = state.player;
  const posted = raids.unlocked.filter((id) => raids.bounties[id]);
  const rumourBlocked = rumourBlockedReason(state);
  const boardBlocked = boardBlockedReason(state);
  const parleyBlocked = kind === "boss" ? parleyBlockedReason(state, ref) : null;
  const bribeBlocked = kind === "boss" ? bribeBlockedReason(state, ref) : null;

  if (kind === "sect" && isEliminated(state, ref)) {
    return (
      <section className="panel">
        <h2>{location.name}</h2>
        <p>{regionName(location.region)}</p>
        <p>PLACEHOLDER: You destroyed this sect. Only ruins remain, and nothing here is of use to you.</p>
        {state.player.sects.ruins?.[ref] && <p className="hp-note">{state.player.sects.ruins[ref]}</p>}
        {!here && (
          <p className="blocked">
            {otherRegion ? "You are in another region." : "You are not here. Click the location on the map to walk there."}
          </p>
        )}
        <p>
          <button onClick={onClose}>Close</button>
        </p>
      </section>
    );
  }

  const study = kind === "realm" ? studyStatus(state, ref) : null;
  const studyBlocked = kind === "realm" ? studyBlockedReason(state, ref) : null;
  const known = study?.phase === "done" ? study.tier : -1;

  return (
    <section className="panel">
      <h2>{location.name}</h2>
      <p>{regionName(location.region)}</p>

      {kind === "abode" && <p>This is your Abode. It is where you cultivate.</p>}
      {kind === "sect" && <p>{sectDef(ref).description}</p>}
      {kind === "sect" && member && <p>You are a member of this sect.</p>}
      {kind === "boss" && <p>{bossRaidDef(ref).name} waits here. You cannot flee this fight.</p>}
      {kind === "realm" && <p>{inheritanceDef(ref).intro}</p>}
      {isPlace && <p>{placeDef(ref).description}</p>}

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

      {here && kind === "sect" && !member && (
        <>
          <h3>Eliminate</h3>
          <p className="hp-note">
            {eliminationRounds(ref).length} battles in a row: disciples, an elder and the master. You cannot flee.
            This cannot be undone.
          </p>
          <button
            disabled={eliminateBlockedReason(state, ref) !== null}
            onClick={() => {
              if (
                window.confirm(
                  `Destroy ${location.name}?\n\nThis is irreversible. If you win, the sect is gone for good, righteous sects will turn against you, and you will be known for it. If you lose, you are badly hurt.`,
                )
              ) {
                onBattle({ kind: "eliminate", sectId: ref });
              }
            }}
          >
            Eliminate
          </button>{" "}
          {eliminateBlockedReason(state, ref) && (
            <span className="hp-note">{eliminateBlockedReason(state, ref)}</span>
          )}
          {import.meta.env.DEV && (
            <p>
              <button
                className="dev"
                disabled={eliminateBlockedReason(state, ref) !== null}
                onClick={() => onDevEliminate(ref)}
              >
                Eliminate instantly (dev)
              </button>
            </p>
          )}
        </>
      )}

      {here && kind === "village" && (
        <>
          <h3>Trade</h3>
          <p className="hp-note">Paid in spirit stones ({itemCount(state, SPIRIT_STONE)} on hand).</p>
          {VILLAGE_GOODS.map((entry, index) => {
            const blocked = villageBlockedReason(state, index);
            return (
              <p key={index}>
                <ItemLabel id={entry.itemId} amount={entry.amount} /> — {entry.price} stones{" "}
                <button disabled={blocked !== null} onClick={() => onVillageBuy(index)}>
                  Buy
                </button>
                {blocked && <span className="hp-note"> {blocked}</span>}
              </p>
            );
          })}

          <h3>Rumours</h3>
          {placesOf(state).lastRumour && <p>{placesOf(state).lastRumour}</p>}
          <button disabled={rumourBlocked !== null} onClick={onRumour}>
            Hear a rumour ({rumourCost(state)} stones)
          </button>
          {rumourBlocked && <span className="hp-note"> {rumourBlocked}</span>}

          <h3>Bounty board</h3>
          {posted.length === 0 ? (
            <p>No bounties are posted.</p>
          ) : (
            posted.map((id) => (
              <p key={id}>
                {bossRaidDef(id).name}:{" "}
                {raids.bounties[id].map((b) => (
                  <ItemLabel key={b.id} id={b.id} amount={b.amount} />
                ))}
              </p>
            ))
          )}
          <button disabled={boardBlocked !== null} onClick={onBoard}>
            Read the board
          </button>
          {boardBlocked && <span className="hp-note"> {boardBlocked}</span>}
        </>
      )}

      {here && isPlace && kind !== "village" && (
        <>
          <h3>{kind === "shrine" ? "Pay your respects" : "Explore the site"}</h3>
          {placesOf(state).results?.[ref] && <p>{placesOf(state).results![ref]}</p>}
          {PLACE_ACTIONS.map((action) => {
            const blocked = placeActionBlockedReason(state, ref, action);
            return (
              <p key={action}>
                <button disabled={blocked !== null} onClick={() => onVisit(ref, action)}>
                  {action === "offering"
                    ? `${PLACE_ACTION_LABELS[action]} (${offeringCost(state)} stones)`
                    : PLACE_ACTION_LABELS[action]}
                </button>
                {blocked && <span className="hp-note"> {blocked}</span>}
              </p>
            );
          })}
        </>
      )}

      {restable && (
        <>
          <h3>Rest</h3>
          {resting ? (
            <>
              <p>You are resting. Injuries heal {CONFIG.restRecoveryFactor}× faster.</p>
              <button onClick={onStopRest}>Stop resting</button>
            </>
          ) : (
            <>
              <button disabled={restBlocked !== null} onClick={() => onRest(location.id)}>
                {kind === "village" ? `Rest at the inn (${innCost(state)} stones)` : "Rest"}
              </button>
              {restBlocked && <span className="hp-note"> {restBlocked}</span>}
            </>
          )}
        </>
      )}

      {here && kind === "boss" && (
        <>
          {parleyOf(state).notes[ref] && <p>{parleyOf(state).notes[ref]}</p>}
          {raidBlockedReason(state, { kind: "boss", id: ref }) ? (
            <p className="blocked">{raidBlockedReason(state, { kind: "boss", id: ref })}</p>
          ) : (
            <>
              <button onClick={() => onBattle({ kind: "boss", id: ref })}>Challenge</button>

              <h3>Talk instead</h3>
              <p>
                <button
                  disabled={parleyBlocked !== null}
                  onClick={() => {
                    if (window.confirm("If the talks fail, the fight begins at once and you cannot flee. Try anyway?")) {
                      onParley(ref);
                    }
                  }}
                >
                  Parley ({Math.round(parleyChance(state, ref) * 100)}% to succeed)
                </button>{" "}
                <span className="hp-note">{parleyBlocked ?? "Uses your Comprehension. Failure means a fight."}</span>
              </p>
              <p>
                <button disabled={bribeBlocked !== null} onClick={() => onBribe(ref)}>
                  Bribe ({bribeCost(ref)} stones)
                </button>{" "}
                {bribeBlocked && <span className="hp-note">{bribeBlocked}</span>}
              </p>
            </>
          )}
        </>
      )}

      {here && kind === "realm" && (
        <>
          {realmBlockedReason(state, ref) ? (
            <p className="blocked">{realmBlockedReason(state, ref)}</p>
          ) : (
            <>
              <h3>Study the entrance</h3>
              {study?.phase === "studying" && (
                <p>You are studying the entrance… {study.secondsLeft}s left.</p>
              )}
              {study?.phase === "done" && <p>{studyHint(state, ref)}</p>}
              {study?.phase === "done" && study.tier === 0 && (
                <p className="hp-note">The markings blur together. You learn little else.</p>
              )}
              {study?.phase === "none" && (
                <p>
                  <button disabled={studyBlocked !== null} onClick={() => onStudy(ref)}>
                    Study ({CONFIG.studyStones} stones, {CONFIG.studyMinutes} min)
                  </button>{" "}
                  <span className="hp-note">
                    {studyBlocked ?? "One try only. Your Comprehension decides how much you learn."}
                  </span>
                </p>
              )}

              <h3>Enter</h3>
              <p>Choose one trial. You cannot flee, and the path you leave is lost for good.</p>
              {inheritanceDef(ref).paths.map((path, i) => (
                <p key={path.id}>
                  <button onClick={() => onBattle({ kind: "realm", id: ref, path: path.id })}>
                    {known >= 1 ? path.label : `An unknown path (${i + 1})`}
                  </button>{" "}
                  {known >= 2 && path.text}
                </p>
              ))}
            </>
          )}
        </>
      )}

      {here && kind === "abode" && state.player.sects.abodeSectId && (
        <>
          <p>You currently cultivate at {sectDef(state.player.sects.abodeSectId).name}.</p>
          <button onClick={onClearAbode}>Make this your Abode again</button>
        </>
      )}

      <p>
        <button onClick={onClose}>Close</button>
      </p>
    </section>
  );
}