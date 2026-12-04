import { REALMS, stageCost } from "../game/definitions/realms";
import {
  cultivationRate,
  excessQi,
  isBreakthroughReady,
  type SimulationResult,
} from "../game/simulate";
import type { GameState } from "../game/types";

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
  onReset: () => void;
}

export function CultivationScreen({
  state,
  offlineSummary,
  onDismissSummary,
  onReset,
}: Props) {
  const { realmIndex, stageIndex, qi, lifetimeQi } = state.player;
  const realm = REALMS[realmIndex];
  const cost = stageCost(realm, stageIndex);
  const percent = Math.min(100, (qi / cost) * 100);
  const ready = isBreakthroughReady(state);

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
          <div className="bar-fill" style={{ width: `${percent}%` }} />
        </div>
        <p>
          {fmt(qi)} / {fmt(cost)} Qi
        </p>

        {ready && (
          <p className="ready">
            Ready to break through. Tempering pool: {fmt(excessQi(state))} Qi
          </p>
        )}

        <p>Cultivation rate: {cultivationRate().toFixed(2)} Qi/s</p>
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