import { useState } from "react";
import { AwakeningScreen } from "./ui/AwakeningScreen";
import { CharacterScreen } from "./ui/CharacterScreen";
import { CultivationScreen } from "./ui/CultivationScreen";
import { useGame } from "./ui/useGame";
import { TechniquesScreen } from "./ui/TechniquesScreen";

type Tab = "cultivation" | "techniques" | "character";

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
  } = useGame();
  const [tab, setTab] = useState<Tab>("cultivation");

  if (!state) return <p className="loading">Loading…</p>;
  if (!state.meta.awakened) return <AwakeningScreen state={state} onBegin={awaken} />;

  return (
    <>
      <nav className="tabs">
        <button aria-pressed={tab === "cultivation"} onClick={() => setTab("cultivation")}>
          Cultivation
        </button>
        <button aria-pressed={tab === "techniques"} onClick={() => setTab("techniques")}>
          Techniques
        </button>
        <button aria-pressed={tab === "character"} onClick={() => setTab("character")}>
          Character
        </button>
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
        <TechniquesScreen state={state} onLearn={learnTechnique} onEquip={equip} />
      )}
      {tab === "character" && <CharacterScreen state={state} />}
    </>
  );
}