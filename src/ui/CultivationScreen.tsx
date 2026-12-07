import { foundationPreview } from "../game/breakthrough";
import { REALMS, stageCost } from "../game/definitions/realms";
import { spiritBand } from "../game/spirit";
import {
    cultivationRate,
    isBreakthroughReady,
    type SimulationResult,
} from "../game/simulate";
import type { GameState } from "../game/types";
import { effectDef } from "../game/definitions/effects";
import { currentInjury } from "../game/effects";
import { formatTime } from "./format";
import { Icon } from "./Icon";

const fmt = (n: number) => Math.floor(n).toLocaleString();

function formatDuration(ms: number): string {
    const totalMinutes = Math.floor(ms / 60_000);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

interface Props {
    state: GameState;
    offlineSummary: SimulationResult | null;
    onDismissSummary: () => void;
    onBreakthrough: () => void;
    onReset: () => void;
}

export function CultivationScreen({
    state,
    offlineSummary,
    onDismissSummary,
    onBreakthrough,
    onReset,
}: Props) {
    const { realmIndex, stageIndex, qi, lifetimeQi } = state.player;
    const realm = REALMS[realmIndex];
    const nextRealm = REALMS[realmIndex + 1];
    const cost = stageCost(realm, stageIndex);
    const percent = Math.min(100, (qi / cost) * 100);
    const preview = isBreakthroughReady(state) ? foundationPreview(state) : null;
    const spirit = state.player.spirit;
    const band = spiritBand(spirit);
    const injury = currentInjury(state.player.effects);

    return (
        <main className="screen">
            {offlineSummary && (
                <section className="panel summary">
                    <h2>Welcome back</h2>
                    <p>
                        You cultivated for {formatDuration(offlineSummary.elapsedMs)} and
                        gathered {fmt(offlineSummary.qiGained)} Qi.
                    </p>
                    <button onClick={onDismissSummary}>Continue</button>
                </section>
            )}

            <section className="panel">
                <h1>
                    {realm.name} — {realm.stages[stageIndex]}
                </h1>

                <div className="bar" role="progressbar" aria-valuenow={Math.round(percent)}>
                    <div className="bar-fill fill-spirit" style={{ width: `${percent}%` }} />
                </div>
                <p>
                    <span className="label">
                        <Icon group="stats" id="qi" size={16} />
                        {fmt(qi)} / {fmt(cost)} Qi
                    </span>
                </p>

                {preview && (
                    <div className="breakthrough">
                        <p className="ready">Ready to break through.</p>
                        <p>Tempering pool: {fmt(preview.excess)} Qi (keeps growing while you wait)</p>
                        <p>
                            Foundation: {preview.score} ({preview.quality.name}) — reward ×
                            {preview.quality.rewardMultiplier.toFixed(2)}
                        </p>
                        <p>
                            Waiting at the threshold: {formatDuration(state.player.temperingSeconds * 1000)}.
                            Waiting longer lowers Spirit.
                        </p>
                        {nextRealm ? (
                            <button onClick={onBreakthrough}>Break through to {nextRealm.name}</button>
                        ) : (
                            <p>This is the highest realm available so far.</p>
                        )}
                    </div>
                )}

                <p>
                    <span className="label">
                        <Icon group="stats" id="qi" size={16} />
                        Cultivation rate: {cultivationRate(state).toFixed(2)} Qi/s
                    </span>
                </p>
                {injury && (
                    <p className="blocked">
                        <Icon group="stats" id={injury.id} size={16} /> {effectDef(injury.id).name}: Qi rate × {effectDef(injury.id).qiMultiplier} — {" "}
                        {formatTime(injury.remainingSeconds)} left
                    </p>
                )}
                <p>
                    <Icon group="stats" id="spirit" size={16} />
                    Spirit: {Math.floor(spirit)} / 100 ({band.name})
                    {band.rateMultiplier < 1 && ` — Qi rate ×${band.rateMultiplier}`}
                </p>
                <p>Lifetime Qi gathered: {fmt(lifetimeQi)}</p>
            </section>

            {import.meta.env.DEV && (
                <button className="dev" onClick={onReset}>
                    Reset save (dev only)
                </button>
            )}
        </main>
    );
}