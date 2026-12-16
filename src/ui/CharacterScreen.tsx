import {
  EQUIP_SLOTS,
  EQUIP_SLOT_NAMES,
  type EquipSlot,
} from "../game/definitions/items";
import { powerLevel } from "../game/power";
import { spiritBand } from "../game/spirit";
import type { GameState } from "../game/types";
import { InnateTraits } from "./InnateTraits";
import { Icon } from "./Icon";
import { ItemLabel } from "./Labels";
import standing from "../assets/sprites/player_standing.png";
import { comprehensionRank } from "../game/definitions/physique";
import { comprehensionOf } from "../game/physique";

interface Props {
  state: GameState;
  onUnequip: (slot: EquipSlot) => void;
  onDevPhysique: () => void
}

export function CharacterScreen({ state, onUnequip, onDevPhysique }: Props) {
  const { lifetimeQi, spirit, equipment } = state.player;
  const band = spiritBand(spirit);
  const power = powerLevel(state);
  const comprehension = comprehensionOf(state.player);

  return (
    <main className="screen">
      <section className="panel">
        <h1>Character</h1>
        <div className="char-top">
          <div className="char-traits">
            <InnateTraits state={state} />
          </div>

          <div className="panel char-frame">
            <img className="char-sprite" src={standing} alt="Your cultivator, standing" />
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>
          <span className="label">
            <Icon group="stats" id="power" size={16} />
            Power Level
          </span>
        </h2>
        <p>
          <strong>{Math.floor(power.total).toLocaleString()}</strong>
        </p>
        <p>
          Realm base {Math.floor(power.base).toLocaleString()} × (1 +{" "}
          {(power.techniqueBonus * 100).toFixed(1)}% combat arts +{" "}
          {(power.equipmentBonus * 100).toFixed(1)}% equipment)
          {power.condition < 1 && ` × ${power.condition.toFixed(2)} (injured)`}
        </p>
      </section>

      <section className="panel">
        <h2>Equipment</h2>
        <ul className="items">
          {EQUIP_SLOTS.map((slot) => {
            const id = equipment[slot];
            return (
              <li key={slot}>
                <span className="label">
                  <Icon group="slots" id={slot} size={32} scale={1} />
                  <strong>{EQUIP_SLOT_NAMES[slot]}:</strong>
                </span>{" "}
                {id ? <ItemLabel id={id} /> : "Empty"}{" "}
                {id && <button onClick={() => onUnequip(slot)}>Unequip</button>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel">
        <h2>Attributes</h2>
        <p>
          <span className="label">
            <Icon group="stats" id="qi" size={16} />
            Cultivation (lifetime Qi gathered): {Math.floor(lifetimeQi).toLocaleString()}
          </span>
        </p>
        <p>
          <span className="label">
            <Icon group="stats" id="spirit" size={16} />
            Spirit: {Math.floor(spirit)} / 100 ({band.name})
          </span>
        </p>
        <p>
          Comprehension: {comprehension} ({comprehensionRank(comprehension)})
        </p>
        <p>Constitution and Foundation arrive with later systems.</p>
      </section>
      {import.meta.env.DEV && (
        <button className="dev" onClick={onDevPhysique}>
          Reroll Physique (dev only)
        </button>
      )}
    </main>
  );
}