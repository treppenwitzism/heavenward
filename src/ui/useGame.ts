import { useCallback, useEffect, useRef, useState } from "react";
import { deleteSave, loadGame, saveGame } from "../game/save";
import { simulate, type SimulationResult } from "../game/simulate";
import { createInitialState } from "../game/state";
import type { GameState } from "../game/types";
import { breakthrough } from "../game/breakthrough";
import { rollCharacter, rollPhysique } from "../game/character";
import { consumeItem } from "../game/consumables";
import { grantStarterKit } from "../game/inventory";
import { equipTechnique, startLearning, upgradeTechnique } from "../game/techniques";
import type { EquipSlot } from "../game/definitions/items";
import { equipItem, unequipItem } from "../game/equipment";
import {
    equipExternal,
    startLearningExternal,
    unequipExternal,
} from "../game/externalTechniques";
import { BOSS_RAIDS } from "../game/definitions/raids";
import { unlockRaid, type RaidTarget } from "../game/raids";
import { answerSectInvite, answerNpc, explore, type ExploreReport } from "../game/exploration";
import { SECTS } from "../game/definitions/sects";
import {
    acceptTask as acceptSectTask,
    buyFromShop,
    claimTask as claimSectTask,
    discoverSects,
    joinSect,
    leaveSect,
    recordSectProgress,
    refreshSectTasks,
    tradeWithSect,
    makeSectAbode,
    leaveSectAbode,
    eliminateSect
} from "../game/sects";
import { battleAction, dismissBattle, startBattle, type BattleAction } from "../game/combat";
import { startUpgradeExternal } from "../game/externalTechniques";
import { INHERITANCE_REALMS } from "../game/definitions/inheritance";
import { discoverRealm } from "../game/inheritance";
import { playerQinggong } from "../game/qinggong";
import { startTravel, type Destination } from "../game/travel";
import { sparOf } from "../game/spar";
import { buyAtVillage, buyRumour, postBounties } from "../game/places";
import { endRest, startRest } from "../game/rest";
import { visitPlace, type PlaceAction } from "../game/placeActions";
import { PLACES } from "../game/definitions/places";
import { ABODE_SPOT, SPOTS } from "../game/definitions/map";
import { discoverPlace } from "../game/places";
import { createRng } from "../game/rng";
import { attemptBribe, attemptParley } from "../game/parley";
import { attemptStudy } from "../game/inheritance";

const TICK_MS = 250;
const AUTOSAVE_MS = 10_000;
const MIN_OFFLINE_SUMMARY_MS = 10_000;

export function useGame() {
    const [state, setState] = useState<GameState | null>(null);
    const [offlineSummary, setOfflineSummary] = useState<SimulationResult | null>(null);
    const stateRef = useRef<GameState | null>(null);
    const ready = state !== null;

    useEffect(() => {
        let cancelled = false;
        (async () => {
            const saved = await loadGame();
            if (cancelled) return;
            const now = Date.now();
            const result = simulate(
                saved ?? createInitialState(now, rollCharacter(Math.random)),
                now,
            ); stateRef.current = result.state;
            setState(result.state);
            if (saved && result.elapsedMs >= MIN_OFFLINE_SUMMARY_MS) {
                setOfflineSummary(result);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!ready) return;
        const id = setInterval(() => {
            const current = stateRef.current;
            if (!current) return;
            const now = Date.now();
            const { state: simulated } = simulate(current, now);
            const next = refreshSectTasks(simulated, now, Math.floor(Math.random() * 2 ** 31));
            stateRef.current = next;
            setState(next);
        }, TICK_MS);
        return () => clearInterval(id);
    }, [ready]);

    useEffect(() => {
        if (!ready) return;
        const save = () => {
            if (stateRef.current) void saveGame(stateRef.current);
        };
        const onVisibility = () => {
            if (document.visibilityState === "hidden") save();
        };
        const id = setInterval(save, AUTOSAVE_MS);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            clearInterval(id);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [ready]);

    const [exploreReport, setExploreReport] = useState<ExploreReport | null>(null);

    const dismissOfflineSummary = useCallback(() => setOfflineSummary(null), []);

    const resetGame = useCallback(async () => {
        await deleteSave();
        const fresh = createInitialState(Date.now(), rollCharacter(Math.random));
        stateRef.current = fresh;
        setState(fresh);
        setOfflineSummary(null);
        setExploreReport(null);
    }, []);

    const applyAction = useCallback(
        (action: (state: GameState, now: number) => GameState | null) => {
            const current = stateRef.current;
            if (!current) return;
            const now = Date.now();
            const { state: caughtUp } = simulate(current, now);
            const next = action(caughtUp, now);
            if (!next) return;
            stateRef.current = next;
            setState(next);
            void saveGame(next);
        },
        [],
    );

    const breakthroughNow = useCallback(() => applyAction(breakthrough), [applyAction]);
    const learnTechnique = useCallback(
        (id: string) => applyAction((s) => startLearning(s, id)),
        [applyAction],
    );
    const equip = useCallback(
        (id: string | null) => applyAction((s) => equipTechnique(s, id)),
        [applyAction],
    );

    const upgrade = useCallback(
        (id: string) => applyAction((s) => upgradeTechnique(s, id)),
        [applyAction],
    );
    const consume = useCallback(
        (id: string) => applyAction((s) => consumeItem(s, id)),
        [applyAction],
    );
    const grantKit = useCallback(() => applyAction((s) => grantStarterKit(s)), [applyAction]);
    const learnArt = useCallback(
        (id: string) => applyAction((s) => startLearningExternal(s, id)),
        [applyAction],
    );
    const equipArt = useCallback(
        (id: string) => applyAction((s) => equipExternal(s, id)),
        [applyAction],
    );
    const unequipArt = useCallback(
        (id: string) => applyAction((s) => unequipExternal(s, id)),
        [applyAction],
    );
    const upgradeArt = useCallback(
        (id: string) => applyAction((s) => startUpgradeExternal(s, id)),
        [applyAction],
    );
    const equipGear = useCallback(
        (id: string) => applyAction((s) => equipItem(s, id)),
        [applyAction],
    );
    const unequipGear = useCallback(
        (slot: EquipSlot) => applyAction((s) => unequipItem(s, slot)),
        [applyAction],
    );

    const devUnlockRaids = useCallback(
        () => applyAction((s) => BOSS_RAIDS.reduce((acc, b) => unlockRaid(acc, b.id) ?? acc, s)),
        [applyAction],
    );

    const exploreNow = useCallback(() => {
        const current = stateRef.current;
        if (!current) return;
        const now = Date.now();
        const { state: caughtUp } = simulate(current, now);
        const outcome = explore(caughtUp, now, Math.floor(Math.random() * 2 ** 31));
        if (!outcome) return;
        const committed = recordSectProgress(outcome.state, "patrol");
        stateRef.current = committed;
        setState(committed);
        if (outcome.report.kind !== "enemy") setExploreReport(outcome.report);
        void saveGame(committed);
    }, []);

    const answerStranger = useCallback((accept: boolean) => {
        const current = stateRef.current;
        if (!current) return;
        const { state: caughtUp } = simulate(current, Date.now());
        const outcome = answerNpc(caughtUp, accept);
        if (!outcome) return;
        stateRef.current = outcome.state;
        setState(outcome.state);
        setExploreReport(outcome.report);
        void saveGame(outcome.state);
    }, []);

    const dismissExploreReport = useCallback(() => setExploreReport(null), []);

    const devResetExploreCooldown = useCallback(
        () =>
            applyAction((s) => ({
                ...s,
                player: { ...s.player, exploration: { ...s.player.exploration, readyAt: 0 } },
            })),
        [applyAction],
    );

    const devLockRaids = useCallback(
        () =>
            applyAction((s) => ({
                ...s,
                player: {
                    ...s.player,
                    raids: { ...s.player.raids, unlocked: [], bounties: {} },
                    exploration: { ...s.player.exploration, pending: null, meetings: {} },
                },
            })),
        [applyAction],
    );

    const answerInvite = useCallback((accept: boolean) => {
        const current = stateRef.current;
        if (!current) return;
        const { state: caughtUp } = simulate(current, Date.now());
        const outcome = answerSectInvite(caughtUp, accept);
        if (!outcome) return;
        stateRef.current = outcome.state;
        setState(outcome.state);
        setExploreReport(outcome.report);
        void saveGame(outcome.state);
    }, []);

    const join = useCallback(
        (id: string) =>
            applyAction((s, now) => joinSect(s, id, now, Math.floor(Math.random() * 2 ** 31))),
        [applyAction],
    );
    const leave = useCallback(() => applyAction(leaveSect), [applyAction]);
    const acceptTask = useCallback(
        (id: string) => applyAction((s) => acceptSectTask(s, id)),
        [applyAction],
    );
    const claimTask = useCallback(
        (id: string) => applyAction((s) => claimSectTask(s, id)),
        [applyAction],
    );
    const buy = useCallback((index: number) => applyAction((s) => buyFromShop(s, index)), [applyAction]);

    const trade = useCallback(
        (sectId: string, index: number) => applyAction((s) => tradeWithSect(s, sectId, index)),
        [applyAction],
    );
    const setSectAbode = useCallback(() => applyAction(makeSectAbode), [applyAction]);
    const clearSectAbode = useCallback(() => applyAction(leaveSectAbode), [applyAction]);

    const devSparWins = useCallback(
        () =>
            applyAction((s) => {
                const m = s.player.sects.membership;
                if (!m) return null;
                const spar = sparOf(s);
                const wins = { ...spar.wins, [m.sectId]: [0, 9, 9, 9] };
                return { ...s, player: { ...s.player, sects: { ...s.player.sects, spar: { ...spar, wins } } } };
            }),
        [applyAction],
    );

    const devKnowAllSects = useCallback(
        () => applyAction((s) => discoverSects(s, SECTS.map((x) => x.id))),
        [applyAction],
    );
    const devSectPoints = useCallback(
        () =>
            applyAction((s) => {
                const m = s.player.sects.membership;
                if (!m) return null;
                const membership = { ...m, points: m.points + 500, earned: m.earned + 500 };
                return { ...s, player: { ...s.player, sects: { ...s.player.sects, membership } } };
            }),
        [applyAction],
    );
    const devRefreshTasks = useCallback(
        () =>
            applyAction((s) => {
                const m = s.player.sects.membership;
                if (!m) return null;
                const membership = { ...m, tasksRefreshedAt: 0 };
                return { ...s, player: { ...s.player, sects: { ...s.player.sects, membership } } };
            }),
        [applyAction],
    );

    const beginBattle = useCallback(
        (target: RaidTarget) =>
            applyAction((s) => startBattle(s, target, Math.floor(Math.random() * 2 ** 31))),
        [applyAction],
    );
    const act = useCallback((action: BattleAction) => applyAction((s) => battleAction(s, action)), [applyAction]);
    const leaveBattle = useCallback(() => applyAction(dismissBattle), [applyAction]);

    const travelTo = useCallback(
        (to: Destination) =>
            applyAction((s, now) => {
                if (s.player.battle) return null;
                return {
                    ...s,
                    player: { ...startTravel(s.player, to, now, playerQinggong(s)), rest: null },
                };
            }),
        [applyAction],
    );

    const villageBuy = useCallback(
        (index: number) => applyAction((s) => buyAtVillage(s, index)),
        [applyAction],
    );
    const hearRumour = useCallback(
        () => applyAction((s) => buyRumour(s, Math.floor(Math.random() * 2 ** 31))),
        [applyAction],
    );
    const readBoard = useCallback(() => applyAction(postBounties), [applyAction]);
    const restAt = useCallback(
        (locationId: string) => applyAction((s) => startRest(s, locationId)),
        [applyAction],
    );
    const endRestNow = useCallback(() => applyAction(endRest), [applyAction]);

    const awaken = useCallback(() => {
        const current = stateRef.current;
        if (!current) return;
        const next = { ...current, meta: { ...current.meta, awakened: true } };
        stateRef.current = next;
        setState(next);
        void saveGame(next);
    }, []);

    const devFindRealms = useCallback(
        () => applyAction((s) => INHERITANCE_REALMS.reduce((acc, r) => discoverRealm(acc, r.id), s)),
        [applyAction],
    );

    const devRevealAll = useCallback(
        () =>
            applyAction((s) => {
                let next = discoverSects(s, SECTS.map((x) => x.id));
                next = PLACES.reduce((acc, p) => discoverPlace(acc, p.id), next);
                next = BOSS_RAIDS.reduce((acc, b) => unlockRaid(acc, b.id) ?? acc, next);
                next = INHERITANCE_REALMS.reduce((acc, r) => discoverRealm(acc, r.id), next);
                return next;
            }),
        [applyAction],
    );

    const devTeleport = useCallback(
        (regionId: string) =>
            applyAction((s) => {
                const spot = SPOTS[`abode:${regionId}`] ?? ABODE_SPOT;
                return {
                    ...s,
                    player: {
                        ...s.player,
                        travel: undefined,
                        rest: null,
                        position: { region: regionId, x: spot.x, y: spot.y, at: `abode:${regionId}` },
                    },
                };
            }),
        [applyAction],
    );

    const visitSite = useCallback(
        (placeId: string, action: PlaceAction) =>
            applyAction((s) => visitPlace(s, placeId, action, Math.floor(Math.random() * 2 ** 31))),
        [applyAction],
    );

    const devRerollPhysique = useCallback(
        () =>
            applyAction((s) => ({
                ...s,
                player: {
                    ...s.player,
                    physique: rollPhysique(createRng(Math.floor(Math.random() * 2 ** 31))),
                },
            })),
        [applyAction],
    );

    const parley = useCallback(
        (bossId: string) =>
            applyAction((s) => attemptParley(s, bossId, Math.floor(Math.random() * 2 ** 31))),
        [applyAction],
    );
    const bribe = useCallback(
        (bossId: string) => applyAction((s) => attemptBribe(s, bossId)),
        [applyAction],
    );

    const study = useCallback(
        (id: string) =>
            applyAction((s) => attemptStudy(s, id, Math.floor(Math.random() * 2 ** 31))),
        [applyAction],
    );

    const devEliminate = useCallback(
        (sectId: string) => applyAction((s) => eliminateSect(s, sectId)?.state ?? null),
        [applyAction],
    );

    return {
        state,
        offlineSummary,
        dismissOfflineSummary,
        resetGame,
        breakthroughNow,
        awaken,
        learnTechnique,
        equip,
        upgrade,
        consume,
        grantKit,
        learnArt,
        equipArt,
        unequipArt,
        equipGear,
        unequipGear,
        devUnlockRaids,
        exploreReport,
        exploreNow,
        answerStranger,
        dismissExploreReport,
        devResetExploreCooldown,
        devLockRaids,
        answerInvite,
        join,
        leave,
        acceptTask,
        claimTask,
        buy,
        devKnowAllSects,
        devSectPoints,
        devRefreshTasks,
        beginBattle,
        act,
        leaveBattle,
        upgradeArt,
        devFindRealms,
        travelTo,
        trade,
        setSectAbode,
        clearSectAbode,
        devSparWins,
        villageBuy,
        hearRumour,
        readBoard,
        restAt,
        endRestNow,
        visitSite,
        devRevealAll,
        devTeleport,
        devRerollPhysique,
        parley,
        bribe,
        study,
        devEliminate,
    };
}