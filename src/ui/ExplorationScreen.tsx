import { itemDef } from "../game/definitions/items";
import { currentEncounter, exploreBlockedReason, type ExploreReport } from "../game/exploration";
import type { GameState } from "../game/types";
import { RaidReportPanel } from "./RaidReportPanel";

interface Props {
    state: GameState;
    report: ExploreReport | null;
    onExplore: () => void;
    onAnswer: (accept: boolean) => void;
    onDismiss: () => void;
    onDevReset: () => void;
}

export function ExplorationScreen({ state, report, onExplore, onAnswer, onDismiss, onDevReset }: Props) {
    const encounter = currentEncounter(state);
    const blocked = exploreBlockedReason(state, state.meta.lastSimulatedAt);

    return (
        <main className="screen">
            <section className="panel">
                <h1>Explore</h1>
                <p>Wander the lands and see what you find. Who you meet, and what you answer, shapes what you can do.</p>
                {encounter ? null : blocked ? (
                    <p className="blocked">{blocked}</p>
                ) : (
                    <button onClick={onExplore}>Explore</button>
                )}
            </section>

            {encounter && (
                <section className="panel">
                    <h2>
                        {encounter.npc.name}, {encounter.npc.title}
                    </h2>
                    <p className="npc-quote">“{encounter.meeting.dialogue}”</p>
                    <p>
                        Reward on clearing the boss:{" "}
                        {encounter.meeting.bounty.map((r) => `${r.amount} × ${itemDef(r.id).name}`).join(", ")}
                    </p>
                    <button onClick={() => onAnswer(true)}>{encounter.meeting.accept}</button>{" "}
                    <button onClick={() => onAnswer(false)}>{encounter.meeting.decline}</button>
                </section>
            )}

            {report?.fight && <RaidReportPanel key={report.fight.seed} report={report.fight} onClose={onDismiss} />}

            {report && !report.fight && report.kind !== "npc" && (
                <section className="panel">
                    <h2>{report.title}</h2>
                    <p>{report.text}</p>
                    {report.rewards.length > 0 && (
                        <p>Found: {report.rewards.map((r) => `${r.amount} × ${itemDef(r.id).name}`).join(", ")}</p>
                    )}
                    <button onClick={onDismiss}>OK</button>
                </section>
            )}

            {report && report.kind === "npc" && !encounter && (
                <section className="panel">
                    <h2>{report.title}</h2>
                    <p className="npc-quote">{report.text}</p>
                    <button onClick={onDismiss}>OK</button>
                </section>
            )}

            {import.meta.env.DEV && (
                <button className="dev" onClick={onDevReset}>
                    Reset explore cooldown (dev only)
                </button>
            )}
        </main>
    );
}