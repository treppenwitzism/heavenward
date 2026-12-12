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
import { Card, type Requirement } from "./Card";
import { formatTime } from "./format";
import { Icon } from "./Icon";
import { ElementLabel, ItemList } from "./Labels";
import { RaidReportPanel } from "./RaidReportPanel";

interface Props {
  state: GameState;
  report: RaidReport | null;
  onRaid: (target: RaidTarget) => void;
  onDismissReport: () => void;
  onDevUnlock: () => void;
}

const TIER_RARITY: Record<string, string> = {
  easy: "common",
  even: "uncommon",
  hard: "rare",
  elite: "epic",
};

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
            <span className="label">
              <Icon group="stats" id={injury.id} size={16} />
              {effectDef(injury.id).name}
            </span>
            : Power ×{effectDef(injury.id).powerMultiplier} — {formatTime(injury.remainingSeconds)} left
          </p>
        )}
      </section>

      {RAID_TIERS.map((tier, index) => {
        const foe = offerEnemy(state, generateOffer(raids.offerSeed, tier, index));
        const effects = [
          <>
            Enemy power ≈ {Math.round(foe.power).toLocaleString()} (
            {(foe.power / power.total).toFixed(2)}× your Power)
          </>,
        ];
        if (foe.element) effects.push(<ElementLabel id={foe.element} />);

        return (
          <Card
            key={tier.id}
            name={foe.name}
            rarity={TIER_RARITY[tier.id] ?? "common"}
            rarityLabel={tier.name}
            effects={effects}
          >
            <button onClick={() => onRaid({ kind: "generated", tier: tier.id })}>Fight</button>
          </Card>
        );
      })}

      {available.map((boss) => {
        const target: RaidTarget = { kind: "boss", id: boss.id };
        const blocked = raidBlockedReason(state, target);
        const finalFoe = boss.rounds[boss.rounds.length - 1].enemy;
        const bounty = raids.bounties[boss.id] ?? [];

        const effects = [
          <>
            {boss.rounds.length} round{boss.rounds.length === 1 ? "" : "s"}
          </>,
          <>Boss power {Math.round(finalFoe.power).toLocaleString()}</>,
          <>Final opponent: {finalFoe.title ? `${finalFoe.name}, ${finalFoe.title}` : finalFoe.name}</>,
        ];
        if (bounty.length > 0) {
          effects.push(
            <>
              Bounty promised by {boss.npc?.name ?? "a stranger"}: <ItemList items={bounty} />
            </>,
          );
        }
        const requirements: Requirement[] = blocked ? [{ met: false, node: blocked }] : [];

        return (
          <Card
            key={boss.id}
            name={boss.name}
            rarity="legendary"
            rarityLabel={`${RAID_TYPE_NAMES[boss.type]} raid`}
            description={boss.story.intro}
            effects={effects}
            requirements={requirements}
          >
            {!blocked && <button onClick={() => onRaid(target)}>Enter raid</button>}
          </Card>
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