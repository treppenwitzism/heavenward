import { CONFIG } from "./config";
import { ELEMENTS } from "./definitions/innate";
import { SPIRIT_HERB } from "./definitions/items";
import { REALMS } from "./definitions/realms";
import { SECT_RANKS, SECTS, sectDef, type SectDef } from "./definitions/sects";
import { addItems, itemCount, spendItems } from "./inventory";
import { unlockRaid } from "./raids";
import { createRng } from "./rng";
import type { GameState, SectMembership, SectsState, SectTask } from "./types";

export function emptySectsState(): SectsState {
  return { known: SECTS.filter((s) => s.startsKnown).map((s) => s.id), membership: null };
}

function withMembership(state: GameState, membership: SectMembership): GameState {
  return {
    ...state,
    player: { ...state.player, sects: { ...state.player.sects, membership } },
  };
}

// ---- Rank ----
export function rankIndex(earned: number): number {
  let index = 0;
  SECT_RANKS.forEach((rank, i) => {
    if (earned >= rank.minEarned) index = i;
  });
  return index;
}

// ---- Discovery ----
export function undiscoveredSects(state: GameState): SectDef[] {
  return SECTS.filter((s) => !state.player.sects.known.includes(s.id));
}

export function discoverSects(state: GameState, ids: string[]): GameState {
  const known = [...new Set([...state.player.sects.known, ...ids])];
  return { ...state, player: { ...state.player, sects: { ...state.player.sects, known } } };
}

// ---- Joining and leaving ----
export function unmetRequirements(state: GameState, sect: SectDef): string[] {
  const { minRealmId, element, weapon } = sect.requirements;
  const { realmIndex, elementalMastery, rootBone } = state.player;
  const unmet: string[] = [];
  if (minRealmId) {
    const needed = REALMS.findIndex((r) => r.id === minRealmId);
    if (realmIndex < needed) unmet.push(`Reach ${REALMS[needed].name}`);
  }
  if (element && elementalMastery[element.id] < element.mastery) {
    unmet.push(`${ELEMENTS[element.id].name} mastery ${element.mastery}`);
  }
  if (weapon && rootBone.weapon !== weapon) {
    unmet.push(`Root Bone weapon: ${weapon[0].toUpperCase()}${weapon.slice(1)}`);
  }
  return unmet;
}

export function joinBlockedReason(state: GameState, sectId: string): string | null {
  if (!state.player.sects.known.includes(sectId)) return "You haven't discovered this sect.";
  if (state.player.sects.membership) return "Leave your current sect first.";
  const unmet = unmetRequirements(state, sectDef(sectId));
  return unmet.length > 0 ? `Requires: ${unmet.join(", ")}` : null;
}

export function joinSect(state: GameState, sectId: string, now: number, seed: number): GameState | null {
  if (joinBlockedReason(state, sectId) !== null) return null;
  return withMembership(state, {
    sectId,
    points: 0,
    earned: 0,
    tasks: generateTasks(state, sectDef(sectId), seed),
    tasksRefreshedAt: now,
  });
}

export function leaveSect(state: GameState): GameState | null {
  if (!state.player.sects.membership) return null;
  return { ...state, player: { ...state.player, sects: { ...state.player.sects, membership: null } } };
}

// ---- Tasks ----
function generateTasks(state: GameState, sect: SectDef, seed: number): SectTask[] {
  const rng = createRng(seed);
  const between = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
  const herbs = between(5, 10);
  const hunts = between(1, 3);
  const patrols = between(3, 6);

  const tasks: SectTask[] = [
    { id: "deliver", kind: "deliver", target: herbs, progress: 0, itemId: SPIRIT_HERB, accepted: true, reward: herbs * 4, claimed: false },
    { id: "hunt", kind: "hunt", target: hunts, progress: 0, accepted: true, reward: hunts * 30, claimed: false },
    { id: "patrol", kind: "patrol", target: patrols, progress: 0, accepted: true, reward: patrols * 8, claimed: false },
  ];

  const open = sect.bossTasks.filter((id) => !state.player.raids.cleared.includes(id));
  if (open.length > 0 && rng() < CONFIG.sectBossTaskChance) {
    tasks.push({
      id: "boss",
      kind: "boss",
      target: 1,
      progress: 0,
      bossId: open[Math.floor(rng() * open.length)],
      accepted: false,
      reward: 600,
      claimed: false,
    });
  }
  return tasks;
}

export function refreshSectTasks(state: GameState, now: number, seed: number): GameState {
  const membership = state.player.sects.membership;
  if (!membership) return state;
  if (now - membership.tasksRefreshedAt < CONFIG.sectTaskRefreshHours * 3_600_000) return state;

  const kept = membership.tasks.filter((t) => t.kind === "boss" && t.accepted && !t.claimed);
  const fresh = generateTasks(state, sectDef(membership.sectId), seed).filter(
    (t) => t.kind !== "boss" || kept.length === 0,
  );
  return withMembership(state, { ...membership, tasks: [...fresh, ...kept], tasksRefreshedAt: now });
}

export function taskDone(state: GameState, task: SectTask): boolean {
  if (task.kind === "boss") return task.accepted && state.player.raids.cleared.includes(task.bossId!);
  if (task.kind === "deliver") return itemCount(state, task.itemId!) >= task.target;
  return task.progress >= task.target;
}

export function recordSectProgress(state: GameState, kind: "hunt" | "patrol"): GameState {
  const membership = state.player.sects.membership;
  if (!membership) return state;
  const tasks = membership.tasks.map((t) =>
    t.kind === kind && !t.claimed ? { ...t, progress: Math.min(t.target, t.progress + 1) } : t,
  );
  return withMembership(state, { ...membership, tasks });
}

export function acceptTask(state: GameState, taskId: string): GameState | null {
  const membership = state.player.sects.membership;
  const task = membership?.tasks.find((t) => t.id === taskId);
  if (!membership || !task || task.kind !== "boss" || task.accepted) return null;
  const unlocked = unlockRaid(state, task.bossId!) ?? state;
  return withMembership(unlocked, {
    ...membership,
    tasks: membership.tasks.map((t) => (t.id === taskId ? { ...t, accepted: true } : t)),
  });
}

export function claimTask(state: GameState, taskId: string): GameState | null {
  const membership = state.player.sects.membership;
  const task = membership?.tasks.find((t) => t.id === taskId);
  if (!membership || !task || task.claimed || !taskDone(state, task)) return null;

  let next = state;
  if (task.kind === "deliver") {
    const spent = spendItems(state, [{ id: task.itemId!, amount: task.target }]);
    if (!spent) return null;
    next = spent;
  }
  return withMembership(next, {
    ...membership,
    points: membership.points + task.reward,
    earned: membership.earned + task.reward,
    tasks: membership.tasks.map((t) => (t.id === taskId ? { ...t, claimed: true } : t)),
  });
}

// ---- Shop ----
export function shopBlockedReason(state: GameState, index: number): string | null {
  const membership = state.player.sects.membership;
  if (!membership) return "You are not in a sect.";
  const entry = sectDef(membership.sectId).shop[index];
  if (!entry) return "Unknown item.";
  if (rankIndex(membership.earned) < entry.minRank) return `Requires ${SECT_RANKS[entry.minRank].name}`;
  if (membership.points < entry.cost) return "Not enough contribution points.";
  return null;
}

export function buyFromShop(state: GameState, index: number): GameState | null {
  if (shopBlockedReason(state, index) !== null) return null;
  const membership = state.player.sects.membership!;
  const entry = sectDef(membership.sectId).shop[index];
  return withMembership(addItems(state, [{ id: entry.itemId, amount: entry.amount }]), {
    ...membership,
    points: membership.points - entry.cost,
  });
}