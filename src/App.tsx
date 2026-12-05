import { useState } from "react";
import { AwakeningScreen } from "./ui/AwakeningScreen";
import { CharacterScreen } from "./ui/CharacterScreen";
import { CultivationScreen } from "./ui/CultivationScreen";
import { ExternalTechniquesScreen } from "./ui/ExternalTechniquesScreen";
import { InventoryScreen } from "./ui/InventoryScreen";
import { TechniquesScreen } from "./ui/TechniquesScreen";
import { useGame } from "./ui/useGame";
import { RaidsScreen } from "./ui/RaidsScreen";
import { ExplorationScreen } from "./ui/ExplorationScreen";
import { SectsScreen } from "./ui/SectsScreen";
import { Scene } from "./ui/Scene";

type Tab = "techniques" | "arts" | "inventory" | "character" | "raids" | "explore" | "sects";

const TABS: { id: Tab; label: string }[] = [
  { id: "techniques", label: "Techniques" },
  { id: "arts", label: "Combat Arts" },
  { id: "explore", label: "Explore" },
  { id: "raids", label: "Raids" },
  { id: "sects", label: "Sects" },
  { id: "inventory", label: "Inventory" },
  { id: "character", label: "Character" },
];

export default function App() {
  const game = useGame();
  const { state } = game;
  const [tab, setTab] = useState<Tab | null>(null);

  if (!state) return <p className="loading">Loading…</p>;
  if (!state.meta.awakened) return <AwakeningScreen state={state} onBegin={game.awaken} />;

  return (
    <div className="app">
      <Scene />

      <nav className="tabs">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            aria-pressed={tab === id}
            onClick={() => setTab(tab === id ? null : id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="stage">
        <div className="pane pane-left">
          <CultivationScreen
            state={state}
            offlineSummary={game.offlineSummary}
            onDismissSummary={game.dismissOfflineSummary}
            onBreakthrough={game.breakthroughNow}
            onReset={game.resetGame}
          />
          </div>

          <div className="pane pane-right">
            {tab === "techniques" && (
              <TechniquesScreen
                state={state}
                onLearn={game.learnTechnique}
                onEquip={game.equip}
                onUpgrade={game.upgrade}
              />
            )}
            {tab === "arts" && (
              <ExternalTechniquesScreen
                state={state}
                onLearn={game.learnArt}
                onEquip={game.equipArt}
                onUnequip={game.unequipArt}
              />
            )}
            {tab === "inventory" && (
              <InventoryScreen
                state={state}
                onUse={game.consume}
                onEquip={game.equipGear}
                onDevGrant={game.grantKit}
              />
            )}
            {tab === "raids" && (
              <RaidsScreen
                state={state}
                report={game.report}
                onRaid={game.startRaid}
                onDismissReport={game.dismissReport}
                onDevUnlock={game.devUnlockRaids}
              />
            )}
            {tab === "explore" && (
              <ExplorationScreen
                state={state}
                report={game.exploreReport}
                onExplore={game.exploreNow}
                onAnswer={game.answerStranger}
                onAnswerInvite={game.answerInvite}
                onDismiss={game.dismissExploreReport}
                onDevReset={game.devResetExploreCooldown}
                onDevLock={game.devLockRaids}
              />
            )}
            {tab === "sects" && <SectsScreen state={state} game={game} />}
            {tab === "character" && <CharacterScreen state={state} onUnequip={game.unequipGear} />}
          </div>
        </div>

      </div>
      );
    }