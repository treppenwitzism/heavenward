import {
  currentEncounter,
  currentSectInvite,
  exploreBlockedReason,
  type ExploreReport,
} from "../game/exploration";
import type { GameState } from "../game/types";
import { ItemList } from "./Labels";
import { inheritanceDef } from "../game/definitions/inheritance";
import { inheritanceOf, realmBlockedReason } from "../game/inheritance";
import type { ReactNode } from "react";

interface Props {
  state: GameState;
  report: ExploreReport | null;
  onExplore: () => void;
  onAnswer: (accept: boolean) => void;
  onAnswerInvite: (accept: boolean) => void;
  onDismiss: () => void;
  onDevReset: () => void;
  onDevLock: () => void;
  onEnterRealm: (id: string, path: string) => void;
  onDevRealms: () => void;
  regionName: string;
  locationPanel?: ReactNode;
}

export function ExplorationScreen({
  state,
  report,
  onExplore,
  onAnswer,
  onAnswerInvite,
  onDismiss,
  onDevReset,
  onDevLock,
  onEnterRealm,
  onDevRealms,
  regionName,
  locationPanel,
}: Props) {
  const encounter = currentEncounter(state);
  const invite = currentSectInvite(state);
  const waiting = encounter !== null || invite !== null;
  const blocked = exploreBlockedReason(state, state.meta.lastSimulatedAt);
  const inheritance = inheritanceOf(state.player);
  const realms = inheritance.found.filter((id) => !inheritance.cleared.includes(id)).map(inheritanceDef);

  return (
    <main className="screen">
      <section className="panel">
        <h1>{regionName}</h1>
        <p>Explore the region, or choose a place on the map. Who you meet, and what you answer, shapes what you can do.</p>
        {waiting ? null : blocked ? (
          <p className="blocked">{blocked}</p>
        ) : (
          <button onClick={onExplore}>Explore the region</button>
        )}
      </section>

      {locationPanel}

      {encounter && (
        <section className="panel">
          <h2>
            {encounter.npc.name}, {encounter.npc.title}
          </h2>
          <p className="npc-quote">“{encounter.meeting.dialogue}”</p>
          <p>
            Reward on clearing the boss: <ItemList items={encounter.meeting.bounty} />
          </p>
          <button onClick={() => onAnswer(true)}>{encounter.meeting.accept}</button>{" "}
          <button onClick={() => onAnswer(false)}>{encounter.meeting.decline}</button>
        </section>
      )}

      {invite && (
        <section className="panel">
          <h2>
            {invite.envoy.name}, {invite.envoy.title}
          </h2>
          <p className="npc-quote">“{invite.envoy.dialogue}”</p>
          <button onClick={() => onAnswerInvite(true)}>{invite.envoy.accept}</button>{" "}
          <button onClick={() => onAnswerInvite(false)}>{invite.envoy.decline}</button>
        </section>
      )}

      {realms.length > 0 && !waiting && (
        <section className="panel">
          <h2>Inheritance Realms</h2>
          {realms.map((realm) => {
            const blocked = realmBlockedReason(state, realm.id);
            return (
              <div key={realm.id}>
                <h3>{realm.name}</h3>
                <p>{realm.intro}</p>
                {blocked ? (
                  <p className="blocked">{blocked}</p>
                ) : (
                  <>
                    <p>Choose one trial. You cannot flee, and the path you leave is lost for good.</p>
                    {realm.paths.map((path) => (
                      <p key={path.id}>
                        <button onClick={() => onEnterRealm(realm.id, path.id)}>{path.label}</button> {path.text}
                      </p>
                    ))}
                  </>
                )}
              </div>
            );
          })}
        </section>
      )}

      {report && report.kind !== "npc" && report.kind !== "sect" && (
        <section className="panel">
          <h2>{report.title}</h2>
          <p>{report.text}</p>
          {report.rewards.length > 0 && (
            <p>Found: <ItemList items={report.rewards} /></p>)}
          <button onClick={onDismiss}>OK</button>
        </section>
      )}

      {report && (report.kind === "npc" || report.kind === "sect") && !waiting && (
        <section className="panel">
          <h2>{report.title}</h2>
          <p className="npc-quote">{report.text}</p>
          <button onClick={onDismiss}>OK</button>
        </section>
      )}

      {import.meta.env.DEV && (
        <>
          <button className="dev" onClick={onDevReset}>
            Reset explore cooldown (dev only)
          </button>{" "}
          <button className="dev" onClick={onDevLock}>
            Lock all boss raids and reset NPC meetings (dev only)
          </button>
          <button className="dev" onClick={onDevRealms}>
            Find all inheritance realms (dev only)
          </button>
        </>
      )}
    </main>
  );
}