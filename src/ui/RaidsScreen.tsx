import { effectDef } from "../game/definitions/effects";
import { ELEMENTS } from "../game/definitions/innate";
import { itemDef } from "../game/definitions/items";
import { BOSS_RAIDS, RAID_TIERS, RAID_TYPE_NAMES } from "../game/definitions/raids";
import { currentInjury } from "../game/effects";
import { powerLevel } from "../game/power";
import {
  generateOffer,
  offerEnemy,
  raidBlockedReason,
  type RaidReport,
  type RaidTarget,
} from "../game/raids";
import type { GameState } from "../game/types";
import { formatTime } from "./format";

interface Props {
  state: GameState;
  report: RaidReport | null;
  onRaid: (target: RaidTarget) => void;
  onDismissReport: () => void;
  onDevUnlock: () => void;
}

export function RaidsScreen({ state, report, onRaid, onDismissReport, onDevUnlock }: Props) {
  const power = powerLevel(state);
  const injury = currentInjury(state.player.effects);
  const { raids } = state.player;
  const available = BOSS_RAIDS.filter(
    (b) => raids.unlocked.includes(b.id) && !raids.cleared.includes(b.id),
  );
  const cleared = BOSS_RAIDS.filter((b) => raids.cleared.includes(b.id));

  return (
    <main className="screen">
      {report && (
        <section className="panel">
          <h2>
            {report.title} — {report.result}
          </h2>
          {report.intro && <p>{report.intro}</p>}
          <p>
            Rounds cleared: {report.roundsCleared} / {report.totalRounds}
          </p>
          {report.rewards.length > 0 && (
            <p>
              Rewards:{" "}
              {report.rewards.map((r) => `${r.amount} × ${itemDef(r.id).name}`).join(", ")}
            </p>
          )}
          {report.injury && <p className="blocked">You were injured ({report.injury}).</p>}
          {report.ending && <p>{report.ending}</p>}
          <details>
            <summary>Battle log ({report.log.length} lines)</summary>
            <pre className="log">{report.log.join("\n")}</pre>
          </details>
          <button onClick={onDismissReport}>Close</button>
        </section>
      )}

      <section className="panel">
        <h1>Raids</h1>
        <p>Your Power: {Math.floor(power.total).toLocaleString()}</p>
        {injury && (
          <p className="blocked">
            {effectDef(injury.id).name}: Power ×{effectDef(injury.id).powerMultiplier} —{" "}
            {formatTime(injury.remainingSeconds)} left
          </p>
        )}
      </section>

      {RAID_TIERS.map((tier, index) => {
        const foe = offerEnemy(state, generateOffer(raids.offerSeed, tier, index));
        return (
          <section className="panel" key={tier.id}>
            <h2>
              {tier.name}: {foe.name}
            </h2>
            <p>
              Enemy power ≈ {Math.round(foe.power).toLocaleString()} (
              {(foe.power / power.total).toFixed(2)}× your Power)
              {foe.element && ` · ${ELEMENTS[foe.element].name}`}
            </p>
            <button onClick={() => onRaid({ kind: "generated", tier: tier.id })}>Fight</button>
          </section>
        );
      })}

      {available.map((boss) => {
        const target: RaidTarget = { kind: "boss", id: boss.id };
        const blocked = raidBlockedReason(state, target);
        const finalFoe = boss.rounds[boss.rounds.length - 1].enemy;
        return (
          <section className="panel" key={boss.id}>
            <h2>{boss.name}</h2>
            <p>
              {RAID_TYPE_NAMES[boss.type]} raid · {boss.rounds.length} round
              {boss.rounds.length === 1 ? "" : "s"} · boss power{" "}
              {Math.round(finalFoe.power).toLocaleString()}
            </p>
            <p>{boss.story.intro}</p>
            {blocked ? (
              <p className="blocked">{blocked}</p>
            ) : (
              <button onClick={() => onRaid(target)}>Enter raid</button>
            )}
          </section>
        );
      })}

      {cleared.length > 0 && (
        <section className="panel">
          <h2>Cleared</h2>
          <ul className="items">
            {cleared.map((boss) => (
              <li key={boss.id}>{boss.name}</li>
            ))}
          </ul>
        </section>
      )}

      {import.meta.env.DEV && (
        <button className="dev" onClick={onDevUnlock}>
          Unlock all boss raids (dev only)
        </button>
      )}
    </main>
  );
}