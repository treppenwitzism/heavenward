import { spiritBand } from "../game/spirit";
import type { GameState } from "../game/types";
import { InnateTraits } from "./InnateTraits";

export function CharacterScreen({ state }: { state: GameState }) {
  const { lifetimeQi, spirit } = state.player;
  const band = spiritBand(spirit);

  return (
    <main className="screen">
      <section className="panel">
        <h1>Character</h1>
        <InnateTraits state={state} />
      </section>

      <section className="panel">
        <h2>Attributes</h2>
        <p>Cultivation (lifetime Qi gathered): {Math.floor(lifetimeQi).toLocaleString()}</p>
        <p>
          Spirit: {Math.floor(spirit)} / 100 ({band.name})
        </p>
        <p>Constitution, Comprehension and Foundation arrive with later systems.</p>
      </section>
    </main>
  );
}