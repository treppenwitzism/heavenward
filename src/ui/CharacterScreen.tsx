import {
  EQUIP_SLOTS,
  EQUIP_SLOT_NAMES,
  itemDef,
  type EquipSlot,
} from "../game/definitions/items";
import { powerLevel } from "../game/power";
import { spiritBand } from "../game/spirit";
import type { GameState } from "../game/types";
import { InnateTraits } from "./InnateTraits";

interface Props {
  state: GameState;
  onUnequip: (slot: EquipSlot) => void;
}

export function CharacterScreen({ state, onUnequip }: Props) {
  const { lifetimeQi, spirit, equipment } = state.player;
  const band = spiritBand(spirit);
  const power = powerLevel(state);

  return (
    <main className="screen">
      <section className="panel">
        <h1>Character</h1>
        <InnateTraits state={state} />
      </section>

      <section className="panel">
        <h2>Power Level</h2>
        <p>
          <strong>{Math.floor(power.total).toLocaleString()}</strong>
        </p>
        <p>
          Realm base {Math.floor(power.base).toLocaleString()} × (1 +{" "}
          {(power.techniqueBonus * 100).toFixed(1)}% combat arts +{" "}
          {(power.equipmentBonus * 100).toFixed(1)}% equipment
          {(power.equipmentBonus * 100).toFixed(1)}% equipment)
          {power.condition < 1 && ` × ${power.condition.toFixed(2)} (injured)`})
        </p>
      </section>

      <section className="panel">
        <h2>Equipment</h2>
        <ul className="items">
          {EQUIP_SLOTS.map((slot) => {
            const id = equipment[slot];
            return (
              <li key={slot}>
                <strong>{EQUIP_SLOT_NAMES[slot]}:</strong> {id ? itemDef(id).name : "Empty"}{" "}
                {id && <button onClick={() => onUnequip(slot)}>Unequip</button>}
              </li>
            );
          })}
        </ul>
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