import { effectDef } from "../game/definitions/effects";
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
import { RaidReportPanel } from "./RaidReportPanel";
import { itemDef } from "../game/definitions/items";
import { ElementLabel } from "./Labels";
import { Icon } from "./Icon";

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
        <RaidReportPanel key={report.seed} report={report} onClose={onDismissReport} />
      )}

      <section className="panel">
        <h1>Raids</h1>
        <p>Your Power: {Math.floor(power.total).toLocaleString()}</p>
        {injury && (
          <p className="blocked">
            <Icon group="stats" id={injury.id} size={16} />{" "}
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
              {foe.element && <> · <ElementLabel id={foe.element} /></>}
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
            <p>
              Final opponent:{" "}
              {finalFoe.title ? `${finalFoe.name}, ${finalFoe.title}` : finalFoe.name}
            </p>
            <p>{boss.story.intro}</p>
            {(raids.bounties[boss.id] ?? []).length > 0 && (
              <p>
                Bounty promised by {boss.npc?.name ?? "a stranger"}:{" "}
                {raids.bounties[boss.id].map((r) => `${r.amount} × ${itemDef(r.id).name}`).join(", ")}
              </p>
            )}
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