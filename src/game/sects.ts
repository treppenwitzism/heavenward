import { CONFIG } from "./config";
import { ELEMENTS } from "./definitions/innate";
import { REALMS } from "./definitions/realms";
import { addItems, itemCount, spendItems } from "./inventory";
import { unlockRaid } from "./raids";
import { createRng } from "./rng";
import type { GameState, SectMembership, SectsState, SectTask } from "./types";
import { SPIRIT_HERB, SPIRIT_STONE } from "./definitions/items";
import { SECT_RANKS, SECTS, sectDef, type SectDef, type SectShopEntry } from "./definitions/sects";
import { sparWins } from "./spar";
import { externalTechniqueDef } from "./definitions/externalTechniques";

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

// ---- Rank: contribution earned AND disciples beaten ----
export function winRank(state: GameState, sectId: string): number {
  let rank = 0;
  while (
    rank + 1 < SECT_RANKS.length &&
    sparWins(state, sectId, rank + 1) >= CONFIG.sectRankWins[rank + 1]
  ) {
    rank++;
  }
  return rank;
}

export function memberRank(state: GameState): number {
  const membership = state.player.sects.membership;
  if (!membership) return 0;
  return Math.min(rankIndex(membership.earned), winRank(state, membership.sectId));
}

export interface RankUpNeeds {
  next: (typeof SECT_RANKS)[number];
  earned: { have: number; need: number };
  wins: { have: number; need: number };
}

export function rankUpNeeds(state: GameState): RankUpNeeds | null {
  const membership = state.player.sects.membership;
  if (!membership) return null;
  const rank = memberRank(state);
  const next = SECT_RANKS[rank + 1];
  if (!next) return null;
  const need = CONFIG.sectRankWins[rank + 1];
  return {
    next,
    earned: { have: Math.min(membership.earned, next.minEarned), need: next.minEarned },
    wins: { have: Math.min(sparWins(state, membership.sectId, rank + 1), need), need },
  };
}

// ---- Trade (outsiders) ----
export function tradePrice(entry: SectShopEntry): number {
  return Math.max(1, Math.ceil(entry.cost * CONFIG.sectTradeStonesPerPoint));
}

export function tradeBlockedReason(state: GameState, sectId: string, index: number): string | null {
  if (!state.player.sects.known.includes(sectId)) return "You haven't discovered this sect.";
  const locked = sectLockedReason(state, sectId);
  if (locked) return locked;
  if (state.player.sects.membership?.sectId === sectId) return "Use the sect shop.";
  const entry = sectDef(sectId).shop[index];
  if (!entry) return "Unknown item.";
  if (entry.minRank > 0) return "Not sold to outsiders.";
  if (itemCount(state, SPIRIT_STONE) < tradePrice(entry)) return "Not enough spirit stones.";
  return null;
}

export function tradeWithSect(state: GameState, sectId: string, index: number): GameState | null {
  if (tradeBlockedReason(state, sectId, index) !== null) return null;
  const entry = sectDef(sectId).shop[index];
  const paid = spendItems(state, [{ id: SPIRIT_STONE, amount: tradePrice(entry) }]);
  return paid ? addItems(paid, [{ id: entry.itemId, amount: entry.amount }]) : null;
}

// ---- Sect as Abode ----
export function sectAbodeBonus(state: GameState): number {
  const membership = state.player.sects.membership;
  if (!membership || state.player.sects.abodeSectId !== membership.sectId) return 0;
  return CONFIG.sectAbodeBonus * sectDef(membership.sectId).scale * (memberRank(state) + 1);
}

export function makeSectAbode(state: GameState): GameState | null {
  const membership = state.player.sects.membership;
  if (!membership || state.player.sects.abodeSectId === membership.sectId) return null;
  return {
    ...state,
    player: { ...state.player, sects: { ...state.player.sects, abodeSectId: membership.sectId } },
  };
}

export function leaveSectAbode(state: GameState): GameState | null {
  if (!state.player.sects.abodeSectId) return null;
  return {
    ...state,
    player: { ...state.player, sects: { ...state.player.sects, abodeSectId: null } },
  };
}

// ---- Discovery ----
export function undiscoveredSects(state: GameState): SectDef[] {
  return SECTS.filter((s) => !state.player.sects.known.includes(s.id));
}

export function discoverSects(state: GameState, ids: string[]): GameState {
  const known = [...new Set([...state.player.sects.known, ...ids])];
  return { ...state, player: { ...state.player, sects: { ...state.player.sects, known } } };
}

// ---- Eliminating sects ----
export const isEliminated = (state: GameState, sectId: string): boolean =>
  (state.player.sects.eliminated ?? []).includes(sectId);

export const notorietyOf = (state: GameState): number => state.player.sects.notoriety ?? 0;

export const isNotorious = (state: GameState): boolean => notorietyOf(state) >= CONFIG.notorietyLockout;

export function sectLockedReason(state: GameState, sectId: string): string | null {
  if (isEliminated(state, sectId)) return "This sect has been destroyed.";
  if (sectDef(sectId).alignment === "righteous" && isNotorious(state)) {
    return "Your deeds are known. They will have nothing to do with you.";
  }
  return null;
}

export function eliminateBlockedReason(state: GameState, sectId: string): string | null {
  if (!state.player.sects.known.includes(sectId)) return "You haven't discovered this sect.";
  if (isEliminated(state, sectId)) return "This sect has been destroyed.";
  if (state.player.sects.membership?.sectId === sectId) return "You cannot destroy your own sect. Leave first.";
  if (state.player.battle) return "Not during a fight.";
  return null;
}

function learnArt(state: GameState, art: string): GameState {
  const { external } = state.player;
  if (external.learned.includes(art)) return state;
  const hasSlot = external.equipped.length < CONFIG.externalTechniqueSlots;
  return {
    ...state,
    player: {
      ...state.player,
      external: {
        ...external,
        learned: [...external.learned, art],
        equipped: hasSlot ? [...external.equipped, art] : external.equipped,
      },
    },
  };
}

export function eliminateSect(
  state: GameState,
  sectId: string,
): { state: GameState; note: string } | null {
  if (eliminateBlockedReason(state, sectId) !== null) return null;
  const def = sectDef(sectId);

  let next = addItems(state, def.treasury.items);
  const artNames: string[] = [];
  for (const art of def.treasury.arts ?? []) {
    if (!next.player.external.learned.includes(art)) {
      next = learnArt(next, art);
      artNames.push(externalTechniqueDef(art).name);
    }
  }

  const stones = def.treasury.items
    .filter((i) => i.id === SPIRIT_STONE)
    .reduce((sum, i) => sum + i.amount, 0);
  const others = def.treasury.items.filter((i) => i.id !== SPIRIT_STONE).length;
  const parts = [`${stones} spirit stones`];
  if (others > 0) parts.push(`${others} kinds of treasure`);
  if (artNames.length > 0) parts.push(artNames.join(", "));
  const note = `You emptied the treasury: ${parts.join(", ")}.`;

  const { sects } = next.player;
  next = {
    ...next,
    player: {
      ...next.player,
      sects: {
        ...sects,
        eliminated: [...(sects.eliminated ?? []), sectId],
        notoriety: (sects.notoriety ?? 0) + CONFIG.notorietyGain[def.alignment],
        ruins: { ...sects.ruins, [sectId]: note },
      },
    },
  };

  let full = note;
  const member = next.player.sects.membership;
  if (member && sectDef(member.sectId).alignment === "righteous" && isNotorious(next)) {
    next = leaveSect(next) ?? next;
    full += ` ${sectDef(member.sectId).name} hears of it and expels you.`;
  }
  return { state: next, note: full };
}

// ---- Joining and leaving ----
export function unmetRequirements(state: GameState, sect: SectDef): string[] {
  const { minRealmId, element, weapon } = sect.requirements;
  const { realmIndex, elementalMastery, rootBone } = state.player;
  const waived = sect.alignment === "demonic" && isNotorious(state);
  const unmet: string[] = [];
  if (minRealmId) {
    const needed = REALMS.findIndex((r) => r.id === minRealmId);
    if (realmIndex < needed) unmet.push(`Reach ${REALMS[needed].name}`);
  }
  if (!waived && element && elementalMastery[element.id] < element.mastery) {
    unmet.push(`${ELEMENTS[element.id].name} mastery ${element.mastery}`);
  }
  if (!waived && weapon && rootBone.weapon !== weapon) {
    unmet.push(`Root Bone weapon: ${weapon[0].toUpperCase()}${weapon.slice(1)}`);
  }
  return unmet;
}

export function joinBlockedReason(state: GameState, sectId: string): string | null {
  if (!state.player.sects.known.includes(sectId)) return "You haven't discovered this sect.";
  const locked = sectLockedReason(state, sectId);
  if (locked) return locked;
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
  return {
    ...state,
    player: {
      ...state.player,
      sects: { ...state.player.sects, membership: null, abodeSectId: null },
    },
  };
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
  if (memberRank(state) < entry.minRank) return `Requires ${SECT_RANKS[entry.minRank].name}`;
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