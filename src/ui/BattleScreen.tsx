import { useEffect, useRef, useState } from "react";
import type { BattleEvent } from "../game/battle";
import { battleItems, type BattleAction, type BattleOutcome, type BattleState } from "../game/combat";
import type { GameState } from "../game/types";
import { Icon } from "./Icon";
import { ElementLabel, ItemLabel, ItemList } from "./Labels";

const READ_TIME_MS: Record<BattleEvent["kind"], number> = {
  round: 1400,
  recovery: 1100,
  attack: 900,
  dialogue: 1200,
  result: 1200,
};

const nf = (n: number) => Math.round(n).toLocaleString();
const percent = (hp: number, max: number) => `${Math.max(0, Math.min(100, (hp / max) * 100))}%`;
const readTime = (e: BattleEvent) =>
  e.kind === "dialogue" ? READ_TIME_MS.dialogue + e.text.length * 45 : READ_TIME_MS[e.kind];

const TITLES: Record<BattleOutcome, string> = {
  victory: "Victory",
  defeat: "Defeat",
  stalemate: "Stalemate",
  fled: "You got away",
};

interface Props {
  battle: BattleState;
  state: GameState;
  onAct: (action: BattleAction) => void;
  onLeave: () => void;
}

export function BattleScreen({ battle, state, onAct, onLeave }: Props) {
  const total = battle.log.length;
  const [shown, setShown] = useState(() => Math.min(total, battle.newFrom + 1));
  const [view, setView] = useState<"main" | "arts" | "items">("main");
  const logRef = useRef<HTMLDivElement>(null);

  const finished = shown >= total;
  const latest = battle.log[Math.max(0, shown - 1)];
  const items = battleItems(state);

  useEffect(() => {
    if (shown >= total) return;
    const id = setTimeout(() => setShown((n) => n + 1), readTime(battle.log[shown - 1]));
    return () => clearTimeout(id);
  }, [shown, total, battle.log]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [shown]);

  const { summary } = battle;

  return (
    <div className="battle">
      <div className="battle-field">
        <div className="battle-card battle-card-enemy">
          <strong>{latest.enemyName}</strong>
          <div className="hp-row">
            <span>Qi</span>
            <span>
              {nf(battle.player.qi)} / {nf(battle.player.qiMax)}
            </span>
            <span>HP</span>
            <div className="bar">
              <div className="bar-fill hp-enemy" style={{ width: percent(latest.enemyHp, latest.enemyHpMax) }} />
            </div>
            <span>
              {nf(latest.enemyHp)} / {nf(latest.enemyHpMax)}
            </span>
          </div>
        </div>

        {/* Placeholders: Tinatamad akong magsprite. */}
        <div className="battle-sprite battle-sprite-enemy" />
        <div className="battle-sprite battle-sprite-player" />

        <div className="battle-card battle-card-player">
          <strong>You</strong>
          <div className="hp-row">
            <span>HP</span>
            <div className="bar">
              <div className="bar-fill" style={{ width: percent(latest.playerHp, latest.playerHpMax) }} />
            </div>
            <span>
              {nf(latest.playerHp)} / {nf(latest.playerHpMax)}
            </span>
          </div>
        </div>
      </div>

      <div className="battle-bottom">
        <div
          className="panel battle-text battle-log"
          ref={logRef}
          onClick={() => setShown((n) => Math.min(total, n + 1))}
        >
          {battle.log.slice(0, shown).map((event, i) => (
            <p key={i} className={`event event-${event.kind}`}>
              {event.kind === "dialogue" ? (
                <>
                  <strong>{event.speaker}:</strong> “{event.text}”
                </>
              ) : (
                event.text
              )}
            </p>
          ))}
        </div>

        <div className="panel battle-menu">
          {!finished && <button onClick={() => setShown(total)}>Skip</button>}

          {finished && battle.result && summary && (
            <div>
              <h2>{TITLES[battle.result]}</h2>
              <p>
                Rounds cleared: {summary.roundsCleared} / {summary.totalRounds}
              </p>
              {summary.rewards.length > 0 && (
                <p>
                  Rewards: <ItemList items={summary.rewards} />
                </p>
              )}
              {summary.injury && (
                <p className="blocked">
                  <Icon group="stats" id={`injury_${summary.injury}`} size={16} /> You were injured ({summary.injury}).
                </p>
              )}
              {summary.note && <p>{summary.note}</p>}
              {summary.ending && <p>{summary.ending}</p>}
              <button onClick={onLeave}>Continue</button>
            </div>
          )}

          {finished && !battle.result && view === "main" && (
            <div className="battle-commands">
              <button onClick={() => onAct({ kind: "attack" })}>
                <span className="label">
                  <Icon group="commands" id="attack" size={32} scale={1} />
                  Attack ({battle.player.weaponName})
                </span>
              </button>
              <button disabled={battle.player.arts.length === 0} onClick={() => setView("arts")}>
                <span className="label">
                  <Icon group="commands" id="art" size={32} scale={1} />
                  Martial Art
                </span>
              </button>
              <button disabled={items.length === 0} onClick={() => setView("items")}>
                <span className="label">
                  <Icon group="commands" id="item" size={32} scale={1} />
                  Item
                </span>
              </button>
              {battle.canFlee && (
                <button onClick={() => onAct({ kind: "flee" })}>
                  <span className="label">
                    <Icon group="commands" id="flee" size={32} scale={1} />
                    Flee
                  </span>
                </button>
              )}
            </div>
          )}

          {finished && !battle.result && view === "arts" && (
            <div className="battle-commands">
              {battle.player.arts.map((art) => {
                return (
                  <button
                    key={art.id}
                    disabled={battle.player.qi < art.cost}
                    onClick={() => onAct({ kind: "art", id: art.id })}
                  >
                    {art.name} {art.element && <ElementLabel id={art.element} />}
                    {` (${nf(art.cost)} Qi)`}
                    {art.gap > 0 && " – outgrown"}
                  </button>
                );
              })}
              <button onClick={() => setView("main")}>Back</button>
            </div>
          )}

          {finished && !battle.result && view === "items" && (
            <div className="battle-commands">
              {items.map((item) => (
                <button key={item.id} onClick={() => onAct({ kind: "item", id: item.id })}>
                  <ItemLabel id={item.id} amount={item.count} /> (heals {Math.round(item.fraction * 100)}%)
                </button>
              ))}
              <button onClick={() => setView("main")}>Back</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}