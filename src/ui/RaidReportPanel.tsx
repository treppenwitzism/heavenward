import { useEffect, useRef, useState } from "react";
import type { BattleEvent } from "../game/battle";
import type { RaidReport } from "../game/raids";
import { Icon } from "./Icon";
import { ItemList } from "./Labels";

const READ_TIME_MS: Record<BattleEvent["kind"], number> = {
  round: 1600,
  recovery: 1600,
  attack: 900,
  dialogue: 1200,
  result: 0,
};

const FAST_FACTOR = 0.35;
const nf = (n: number) => Math.round(n).toLocaleString();
const percent = (hp: number, max: number) =>
  `${Math.max(0, Math.min(100, (hp / max) * 100))}%`;

function readTime(event: BattleEvent): number {
  const base = READ_TIME_MS[event.kind];
  return event.kind === "dialogue" ? base + event.text.length * 45 : base;
}

const RESULT_TITLES = { victory: "Victory", defeat: "Defeat", stalemate: "Stalemate" };

interface Props {
  report: RaidReport;
  onClose: () => void;
}

export function RaidReportPanel({ report, onClose }: Props) {
  const [shown, setShown] = useState(1);
  const [fast, setFast] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  const total = report.events.length;
  const finished = shown >= total;
  const latest = report.events[shown - 1];

  useEffect(() => {
    if (shown >= total) return;
    const delay = readTime(report.events[shown - 1]) * (fast ? FAST_FACTOR : 1);
    const id = setTimeout(() => setShown((n) => n + 1), delay);
    return () => clearTimeout(id);
  }, [shown, total, fast, report.events]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [shown]);

  return (
    <section className="panel">
      <h2>
        {report.title}
        {finished && ` — ${RESULT_TITLES[report.result]}`}
      </h2>
      {report.intro && <p>{report.intro}</p>}

      <div className="hp-row">
        <span>You</span>
        <div className="bar">
          <div
            className="bar-fill"
            style={{ width: percent(latest.playerHp, latest.playerHpMax) }}
          />
        </div>
        <span>
          {nf(latest.playerHp)} / {nf(latest.playerHpMax)}
        </span>
      </div>
      <div className="hp-row">
        <span>{latest.enemyName}</span>
        <div className="bar">
          <div
            className="bar-fill hp-enemy"
            style={{ width: percent(latest.enemyHp, latest.enemyHpMax) }}
          />
        </div>
        <span>
          {nf(latest.enemyHp)} / {nf(latest.enemyHpMax)}
        </span>
      </div>

      <div className="battle-log" ref={logRef}>
        {report.events.slice(0, shown).map((event, i) => (
          <p key={i} className={`event event-${event.kind}`}>
            {event.kind === "dialogue" ? (
              <>
                <strong>{event.speaker}:</strong> “{event.text}”
              </>
            ) : (
              event.text
            )}
            {event.kind === "attack" && (
              <span className="hp-note">
                {" "}
                (You {nf(event.playerHp)} · {event.enemyName} {nf(event.enemyHp)})
              </span>
            )}
          </p>
        ))}
      </div>

      {!finished && (
        <p>
          <button onClick={() => setShown(total)}>Skip</button>{" "}
          <button onClick={() => setFast((f) => !f)}>{fast ? "Normal speed" : "Fast"}</button>
        </p>
      )}

      {finished && (
        <>
          <p>
            Rounds cleared: {report.roundsCleared} / {report.totalRounds}
          </p>
          {report.rewards.length > 0 && (
            <p>
              Rewards: <ItemList items={report.rewards} />
            </p>
          )}
          {report.injury && (
            <p className="blocked">
              <Icon group="stats" id={`injury_${report.injury}`} size={16} /> You were injured ({report.injury}).
            </p>
          )}          {report.ending && <p>{report.ending}</p>}
        </>
      )}

      <button onClick={onClose}>Close</button>
    </section>
  );
}