import { CultivationScreen } from "./ui/CultivationScreen";
import { useGame } from "./ui/useGame";

export default function App() {
  const { state, offlineSummary, dismissOfflineSummary, resetGame, breakthroughNow } =
    useGame();

  if (!state) return <p className="loading">Loading…</p>;

  return (
    <CultivationScreen
      state={state}
      offlineSummary={offlineSummary}
      onDismissSummary={dismissOfflineSummary}
      onBreakthrough={breakthroughNow}
      onReset={resetGame}
    />
  );
}