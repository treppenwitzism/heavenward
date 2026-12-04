import { useState } from "react";
import { AwakeningScreen } from "./ui/AwakeningScreen";
import { CharacterScreen } from "./ui/CharacterScreen";
import { CultivationScreen } from "./ui/CultivationScreen";
import { useGame } from "./ui/useGame";

type Tab = "cultivation" | "character";

export default function App() {
  const {
    state,
    offlineSummary,
    dismissOfflineSummary,
    resetGame,
    breakthroughNow,
    awaken,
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
        <button aria-pressed={tab === "character"} onClick={() => setTab("character")}>
          Character
        </button>
      </nav>

      {tab === "cultivation" ? (
        <CultivationScreen
          state={state}
          offlineSummary={offlineSummary}
          onDismissSummary={dismissOfflineSummary}
          onBreakthrough={breakthroughNow}
          onReset={resetGame}
        />
      ) : (
        <CharacterScreen state={state} />
      )}
    </>
  );
}