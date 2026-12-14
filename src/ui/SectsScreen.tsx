import { CONFIG } from "../game/config";
import { bossRaidDef } from "../game/definitions/raids";
import { SECT_RANKS, regionName, sectDef } from "../game/definitions/sects";
import { itemCount } from "../game/inventory";
import type { GameState, SectTask } from "../game/types";
import { formatTime } from "./format";
import type { useGame } from "./useGame";
import type { ReactNode } from "react";
import { ItemLabel } from "./Labels";
import {
  memberRank,
  rankUpNeeds,
  sectAbodeBonus,
  shopBlockedReason,
  taskDone,
  undiscoveredSects,
} from "../game/sects";

type Game = ReturnType<typeof useGame>;

interface Props {
  state: GameState;
  game: Game;
}

function describeTask(task: SectTask): ReactNode {
  switch (task.kind) {
    case "deliver":
      return (
        <>
          Deliver {task.target} × <ItemLabel id={task.itemId!} />
        </>
      );
    case "hunt":
      return `Win ${task.target} fight${task.target === 1 ? "" : "s"} (raids or ambushes)`;
    case "patrol":
      return `Explore ${task.target} times`;
    case "boss":
      return `Special: eliminate ${bossRaidDef(task.bossId!).name}`;
  }
}

function progressText(state: GameState, task: SectTask): string {
  if (task.kind === "deliver") return `${Math.min(itemCount(state, task.itemId!), task.target)} / ${task.target}`;
  if (task.kind === "boss") {
    if (!task.accepted) return "Not accepted";
    return taskDone(state, task) ? "Boss defeated" : "Raid unlocked. Clear it in the Raids tab.";
  }
  return `${task.progress} / ${task.target}`;
}

export function SectsScreen({ state, game }: Props) {
  const { membership } = state.player.sects;
  const hidden = undiscoveredSects(state).length;

  if (!membership) {
    return (
      <main className="screen">
        <section className="panel">
          <h1>Sects</h1>
          <p>
            You belong to no sect. Find a sect on the Explore map and walk to its location to join
            it. A sect gives you tasks, contribution points and a shop.
          </p>
          {hidden > 0 && (
            <p>
              {hidden} sect{hidden === 1 ? "" : "s"} remain{hidden === 1 ? "s" : ""} undiscovered.
              Keep exploring.
            </p>
          )}
        </section>

        {import.meta.env.DEV && (
          <button className="dev" onClick={game.devKnowAllSects}>
            Discover all sects (dev only)
          </button>
        )}
      </main>
    );
  }

  const sect = sectDef(membership.sectId);
  const rank = memberRank(state);
  const needs = rankUpNeeds(state);
  const abodeBonus = sectAbodeBonus(state);
  const refreshIn = Math.max(
    0,
    (membership.tasksRefreshedAt + CONFIG.sectTaskRefreshHours * 3_600_000 - state.meta.lastSimulatedAt) / 1000,
  );

  return (
    <main className="screen">
      <section className="panel">
        <h1>{sect.name}</h1>
        <p>{sect.description}</p>
        <p>Rank: {SECT_RANKS[rank].name}</p>
        {needs && (
          <p>
            To become {needs.next.name}: {needs.earned.have.toLocaleString()} /{" "}
            {needs.earned.need.toLocaleString()} contribution earned
            {needs.wins.need > 0 &&
              `, ${needs.wins.have} / ${needs.wins.need} ${needs.next.name}s beaten in spars`}
          </p>
        )}
        {abodeBonus > 0 && (
          <p>Your Abode: this sect (+{(abodeBonus * 100).toFixed(1)}% cultivation)</p>
        )}
        <p>
          Contribution: {membership.points.toLocaleString()} (earned {membership.earned.toLocaleString()})
        </p>
        <p>{regionName(sect.region)}. To leave the sect, walk to it on the Explore map.</p>
      </section>

      <section className="panel">
        <h2>Tasks</h2>
        <p>New tasks in {formatTime(refreshIn)}.</p>
        <ul className="items">
          {membership.tasks.map((task) => (
            <li key={task.id}>
              <strong>{describeTask(task)}</strong> — {task.reward} contribution
              <br />
              {task.claimed ? "Claimed" : progressText(state, task)}{" "}
              {!task.claimed && task.kind === "boss" && !task.accepted && (
                <button onClick={() => game.acceptTask(task.id)}>Accept</button>
              )}
              {!task.claimed && taskDone(state, task) && (
                <button onClick={() => game.claimTask(task.id)}>Claim</button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>Shop</h2>
        <ul className="items">
          {sect.shop.map((entry, index) => {
            const blocked = shopBlockedReason(state, index);
            return (
              <li key={index}>
                <ItemLabel id={entry.itemId} amount={entry.amount} /> — {entry.cost} contribution{" "}
                <button disabled={blocked !== null} onClick={() => game.buy(index)}>
                  Buy
                </button>
                {blocked && <span className="hp-note"> {blocked}</span>}
              </li>
            );
          })}
        </ul>
      </section>

      {import.meta.env.DEV && (
        <>
          <button className="dev" onClick={game.devSectPoints}>
            +500 contribution (dev only)
          </button>{" "}
          <button className="dev" onClick={game.devRefreshTasks}>
            Refresh tasks now (dev only)
          </button>
          <button className="dev" onClick={game.devSparWins}>
            Grant spar wins (dev only)
          </button>{" "}
        </>
      )}
    </main>
  );
}