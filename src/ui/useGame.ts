import { useCallback, useEffect, useRef, useState } from "react";
import { deleteSave, loadGame, saveGame } from "../game/save";
import { simulate, type SimulationResult } from "../game/simulate";
import { createInitialState } from "../game/state";
import type { GameState } from "../game/types";
import { breakthrough } from "../game/breakthrough";
import { rollCharacter } from "../game/character";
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
import { runRaid, unlockRaid, type RaidReport, type RaidTarget } from "../game/raids";
import { answerNpc, explore, type ExploreReport } from "../game/exploration";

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
            const { state: next } = simulate(current, Date.now());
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

    const [report, setReport] = useState<RaidReport | null>(null);

    const dismissOfflineSummary = useCallback(() => setOfflineSummary(null), []);

    const resetGame = useCallback(async () => {
        await deleteSave();
        const fresh = createInitialState(Date.now(), rollCharacter(Math.random));
        stateRef.current = fresh;
        setState(fresh);
        setOfflineSummary(null);
        setReport(null);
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
    const equipGear = useCallback(
        (id: string) => applyAction((s) => equipItem(s, id)),
        [applyAction],
    );
    const unequipGear = useCallback(
        (slot: EquipSlot) => applyAction((s) => unequipItem(s, slot)),
        [applyAction],
    );

    const startRaid = useCallback((target: RaidTarget) => {
        const current = stateRef.current;
        if (!current) return;
        const now = Date.now();
        const { state: caughtUp } = simulate(current, now);
        const outcome = runRaid(caughtUp, target, Math.floor(Math.random() * 2 ** 31));
        if (!outcome) return;
        stateRef.current = outcome.state;
        setState(outcome.state);
        setReport(outcome.report);
        void saveGame(outcome.state);
    }, []);

    const dismissReport = useCallback(() => setReport(null), []);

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
        stateRef.current = outcome.state;
        setState(outcome.state);
        setExploreReport(outcome.report);
        void saveGame(outcome.state);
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

    const awaken = useCallback(() => {
        const current = stateRef.current;
        if (!current) return;
        const next = { ...current, meta: { ...current.meta, awakened: true } };
        stateRef.current = next;
        setState(next);
        void saveGame(next);
    }, []);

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
        report,
        startRaid,
        dismissReport,
        devUnlockRaids,
        exploreReport,
        exploreNow,
        answerStranger,
        dismissExploreReport,
        devResetExploreCooldown,
    };
}