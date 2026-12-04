import { CONFIG } from "../game/config";
import { ELEMENTS } from "../game/definitions/innate";
import { itemDef } from "../game/definitions/items";
import { INTERNAL_TECHNIQUES, techniqueDef } from "../game/definitions/techniques";
import {
  learnBlockedReason,
  learnSpeed,
  techniqueQiBonus,
  techniqueRank,
  techniqueRateMultiplier,
  upgradeBlockedReason,
  upgradeCost,
} from "../game/techniques";
import type { GameState } from "../game/types";

function formatTime(seconds: number): string {
  if (seconds < 60) return `${Math.ceil(seconds)}s`;
  const minutes = Math.ceil(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

interface Props {
  state: GameState;
  onLearn: (id: string) => void;
  onEquip: (id: string | null) => void;
  onUpgrade: (id: string) => void;
}

export function TechniquesScreen({ state, onLearn, onEquip, onUpgrade }: Props) {
  const { techniques, root } = state.player;
  const equipped = techniques.equipped ? techniqueDef(techniques.equipped) : null;

  return (
    <main className="screen">
      <section className="panel">
        <h1>Internal Techniques</h1>
        <p>
          Equipped: {equipped ? equipped.name : "None"} — Qi rate ×
          {techniqueRateMultiplier(techniques).toFixed(2)}
        </p>
      </section>

      {INTERNAL_TECHNIQUES.map((def) => {
        const learned = techniques.learned.includes(def.id);
        const isEquipped = techniques.equipped === def.id;
        const isLearning = techniques.learningId === def.id;
        const progress = techniques.progress[def.id] ?? 0;
        const percent = Math.min(100, (progress / def.learnSeconds) * 100);
        const blocked = learnBlockedReason(state, def);
        const speed = learnSpeed(root, def);
        const remaining = formatTime((def.learnSeconds - progress) / speed);

        const rank = techniqueRank(techniques, def.id);
        const cost = upgradeCost(def, rank);
        const upgradeBlocked = learned ? upgradeBlockedReason(state, def) : null;

        return (
          <section className="panel" key={def.id}>
            <h2>{def.name}</h2>
            <p>
              {def.rarity} · {def.element ? ELEMENTS[def.element].name : "Neutral"} · Qi +
              {Math.round(techniqueQiBonus(def, rank) * 100)}%
              {def.masteryPerHour > 0 && ` · +${def.masteryPerHour} mastery/hour`}
            </p>

            {learned ? (
              <>
                <p>
                  Rank {rank} / {CONFIG.techniqueMaxRank}
                </p>
                {isEquipped ? (
                  <button onClick={() => onEquip(null)}>Unequip</button>
                ) : (
                  <button onClick={() => onEquip(def.id)}>Equip</button>
                )}{" "}
                {upgradeBlocked ? (
                  <p className="blocked">{upgradeBlocked}</p>
                ) : (
                  cost && (
                    <button onClick={() => onUpgrade(def.id)}>
                      Upgrade to rank {rank + 1} ({cost.stones} Spirit Stones +{" "}
                      {cost.materialCount} {itemDef(cost.materialId).name})
                    </button>
                  )
                )}
              </>
            ) : (
              <>
                {progress > 0 && (
                  <div className="bar" role="progressbar" aria-valuenow={Math.round(percent)}>
                    <div className="bar-fill" style={{ width: `${percent}%` }} />
                  </div>
                )}
                {speed < 1 && <p>Learns at ×{speed} speed (not your element)</p>}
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