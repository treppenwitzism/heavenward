import type { GameState } from "../game/types";
import { InnateTraits } from "./InnateTraits";

interface Props {
  state: GameState;
  onBegin: () => void;
}

export function AwakeningScreen({ state, onBegin }: Props) {
  return (
    <main className="screen">
      <section className="panel">
        <h1>Your destiny is revealed</h1>
        <p>Before your first breath of Qi, the heavens weigh your innate talent.</p>
        <InnateTraits state={state} />
        <button onClick={onBegin}>Begin cultivation</button>
      </section>
    </main>
  );
}