import { CONFIG } from "../game/config";
import {
  EXTERNAL_TECHNIQUES,
  externalTechniqueDef,
} from "../game/definitions/externalTechniques";
import { ELEMENTS, WEAPON_NAMES } from "../game/definitions/innate";
import {
  externalLearnBlockedReason,
  externalLearnSpeed,
  externalPowerContribution,
  isAligned,
} from "../game/externalTechniques";
import type { GameState } from "../game/types";
import { formatTime } from "./format";

interface Props {
  state: GameState;
  onLearn: (id: string) => void;
  onEquip: (id: string) => void;
  onUnequip: (id: string) => void;
}

export function ExternalTechniquesScreen({ state, onLearn, onEquip, onUnequip }: Props) {
  const { external } = state.player;
  const slots = CONFIG.externalTechniqueSlots;
  const full = external.equipped.length >= slots;

  return (
    <main className="screen">
      <section className="panel">
        <h1>Combat Arts</h1>
        <p>
          Equipped ({external.equipped.length}/{slots}):{" "}
          {external.equipped.length > 0
            ? external.equipped.map((id) => externalTechniqueDef(id).name).join(", ")
            : "None"}
        </p>
        <p>Equipped arts add to your Power Level and are used in rotation in battle.</p>
      </section>

      {EXTERNAL_TECHNIQUES.map((def) => {
        const learned = external.learned.includes(def.id);
        const isEquipped = external.equipped.includes(def.id);
        const isLearning = external.learningId === def.id;
        const progress = external.progress[def.id] ?? 0;
        const percent = Math.min(100, (progress / def.learnSeconds) * 100);
        const blocked = externalLearnBlockedReason(state, def);
        const speed = externalLearnSpeed(state.player, def);
        const remaining = formatTime((def.learnSeconds - progress) / speed);
        const power = externalPowerContribution(state.player, def);

        return (
          <section className="panel" key={def.id}>
            <h2>{def.name}</h2>
            <p>
              {def.rarity} · {WEAPON_NAMES[def.weapon]} ·{" "}
              {def.element ? ELEMENTS[def.element].name : "Neutral"} · Power +
              {(power * 100).toFixed(1)}%
            </p>
            {isAligned(state.player, def) && (
              <p>Matches your Root Bone — learns ×{speed.toFixed(2)} speed</p>
            )}

            {learned ? (
              isEquipped ? (
                <button onClick={() => onUnequip(def.id)}>Unequip</button>
              ) : full ? (
                <p className="blocked">All {slots} slots are in use</p>
              ) : (
                <button onClick={() => onEquip(def.id)}>Equip</button>
              )
            ) : (
              <>
                {progress > 0 && (
                  <div className="bar" role="progressbar" aria-valuenow={Math.round(percent)}>
                    <div className="bar-fill fill-progress" style={{ width: `${percent}%` }} />
                  </div>
                )}
                {blocked ? (
                  <p className="blocked">{blocked}</p>
                ) : isLearning ? (
                  <p>Learning… {remaining} left</p>
                ) : (
                  <button onClick={() => onLearn(def.id)}>
                    {progress > 0 ? "Resume learning" : "Learn"} ({remaining})
                  </button>
                )}
              </>
            )}
          </section>
        );
      })}
    </main>
  );
}