import { CONFIG } from "../game/config";
import { INTERNAL_TECHNIQUES, techniqueDef } from "../game/definitions/techniques";
import {
  learnBlockedReason,
  techniqueLearnSpeed,
  techniqueQiBonus,
  techniqueRank,
  techniqueRateMultiplier,
  upgradeBlockedReason,
  upgradeCost,
} from "../game/techniques";
import type { GameState } from "../game/types";
import { Card, type Requirement } from "./Card";
import { formatTime } from "./format";
import { ElementLabel, ItemLabel } from "./Labels";

interface Props {
  state: GameState;
  onLearn: (id: string) => void;
  onEquip: (id: string | null) => void;
  onUpgrade: (id: string) => void;
}

export function TechniquesScreen({ state, onLearn, onEquip, onUpgrade }: Props) {
  const { techniques } = state.player;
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
        const speed = techniqueLearnSpeed(state.player, def);
        const remaining = formatTime((def.learnSeconds - progress) / speed);

        const rank = techniqueRank(techniques, def.id);
        const cost = upgradeCost(def, rank);
        const upgradeBlocked = learned ? upgradeBlockedReason(state, def) : null;

        const effects = [
          def.element ? <ElementLabel id={def.element} /> : <>Neutral</>,
          <>Qi +{Math.round(techniqueQiBonus(def, rank) * 100)}%</>,
        ];
        if (def.masteryPerHour > 0) effects.push(<>+{def.masteryPerHour} mastery/hour</>);
        if (learned) {
          effects.push(
            <>
              Rank {rank} / {CONFIG.techniqueMaxRank}
            </>,
          );
        } else if (speed < 1) {
          effects.push(<>Learns at ×{speed} speed (not your element)</>);
        }

        const requirements: Requirement[] = !learned && blocked ? [{ met: false, node: blocked }] : [];

        return (
          <Card key={def.id} name={def.name} rarity={def.rarity} effects={effects} requirements={requirements}>
            {learned ? (
              <>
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
                      Upgrade to rank {rank + 1} ({cost.stones} Spirit Stones + {cost.materialCount}{" "}
                      <ItemLabel id={cost.materialId} />)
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
                {blocked ? null : isLearning ? (
                  <p>Learning… {remaining} left</p>
                ) : (
                  <button onClick={() => onLearn(def.id)}>
                    {progress > 0 ? "Resume learning" : "Learn"} ({remaining})
                  </button>
                )}
              </>
            )}
          </Card>
        );
      })}
    </main>
  );
}