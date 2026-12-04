import { useState } from "react";
import { AwakeningScreen } from "./ui/AwakeningScreen";
import { CharacterScreen } from "./ui/CharacterScreen";
import { CultivationScreen } from "./ui/CultivationScreen";
import { InventoryScreen } from "./ui/InventoryScreen";
import { TechniquesScreen } from "./ui/TechniquesScreen";
import { useGame } from "./ui/useGame";

type Tab = "cultivation" | "techniques" | "inventory" | "character";

const TABS: { id: Tab; label: string }[] = [
  { id: "cultivation", label: "Cultivation" },
  { id: "techniques", label: "Techniques" },
  { id: "inventory", label: "Inventory" },
  { id: "character", label: "Character" },
];

export default function App() {
  const {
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
  } = useGame();
  const [tab, setTab] = useState<Tab>("cultivation");

  if (!state) return <p className="loading">Loading…</p>;
  if (!state.meta.awakened) return <AwakeningScreen state={state} onBegin={awaken} />;

  return (
    <>
      <nav className="tabs">
        {TABS.map(({ id, label }) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      {tab === "cultivation" && (
        <CultivationScreen
          state={state}
          offlineSummary={offlineSummary}
          onDismissSummary={dismissOfflineSummary}
          onBreakthrough={breakthroughNow}
          onReset={resetGame}
        />
      )}
      {tab === "techniques" && (
        <TechniquesScreen
          state={state}
          onLearn={learnTechnique}
          onEquip={equip}
          onUpgrade={upgrade}
        />
      )}
      {tab === "inventory" && (
        <InventoryScreen state={state} onUse={consume} onDevGrant={grantKit} />
      )}
      {tab === "character" && <CharacterScreen state={state} />}
    </>
  );
}