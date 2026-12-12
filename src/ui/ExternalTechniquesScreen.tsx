import { CONFIG } from "../game/config";
import {
  EXTERNAL_TECHNIQUES,
  externalTechniqueDef,
} from "../game/definitions/externalTechniques";
import { REALMS } from "../game/definitions/realms";
import {
  artName,
  artQiCost,
  artTier,
  artUpgradeBlockedReason,
  artUpgradeNeeds,
  externalLearnBlockedReason,
  externalLearnSpeed,
  externalPowerContribution,
  isAligned,
} from "../game/externalTechniques";
import type { GameState } from "../game/types";
import { Card, type Requirement } from "./Card";
import { formatTime } from "./format";
import { ElementLabel, WeaponLabel } from "./Labels";

interface Props {
  state: GameState;
  onLearn: (id: string) => void;
  onEquip: (id: string) => void;
  onUnequip: (id: string) => void;
  onUpgrade: (id: string) => void;
}

export function ExternalTechniquesScreen({ state, onLearn, onEquip, onUnequip, onUpgrade }: Props) {
  const { external, realmIndex, elementalMastery } = state.player;
  const slots = CONFIG.externalTechniqueSlots;
  const full = external.equipped.length >= slots;

  return (
    <main className="screen">
      <section className="panel">
        <h1>Combat Arts</h1>
        <p>
          Equipped ({external.equipped.length}/{slots}):{" "}
          {external.equipped.length > 0
            ? external.equipped.map((id) => artName(state.player, externalTechniqueDef(id))).join(", ")
            : "None"}
        </p>
        <p>
          Equipped arts add to your Power Level. In battle you choose when to use them, and each use
          costs Qi. An art loses strength once you outgrow its realm.
        </p>
      </section>

      {EXTERNAL_TECHNIQUES.filter((d) => !d.inheritanceOnly || external.learned.includes(d.id)).map((def) => {
        const learned = external.learned.includes(def.id);
        const isEquipped = external.equipped.includes(def.id);
        const isLearning = external.learningId === def.id;
        const progress = external.progress[def.id] ?? 0;
        const percent = Math.min(100, (progress / def.learnSeconds) * 100);
        const blocked = externalLearnBlockedReason(state, def);
        const speed = externalLearnSpeed(state.player, def);
        const remaining = formatTime((def.learnSeconds - progress) / speed);
        const power = externalPowerContribution(state.player, def);

        const tier = artTier(state.player, def);
        const gap = Math.max(0, realmIndex - tier);
        const strength = CONFIG.battleArtDecay ** gap;
        const needs = artUpgradeNeeds(state.player, def);
        const upgradeBlocked = artUpgradeBlockedReason(state, def);
        const upgrading = external.upgradingId === def.id;
        const refineLeft = formatTime((needs.seconds - (external.upgradeProgress?.[def.id] ?? 0)) / speed);

        const effects = [
          <>Power +{(power * 100).toFixed(1)}%</>,
          <WeaponLabel id={def.weapon} />,
          def.element ? <ElementLabel id={def.element} /> : <>Neutral</>,
          <>
            {REALMS[tier].name} tier · costs {artQiCost(state.player, def)} Qi
          </>,
        ];
        if (gap > 0) {
          effects.push(
            <span className="blocked">
              Outgrown by {gap} realm{gap === 1 ? "" : "s"}: {Math.round(strength * 100)}% damage
            </span>,
          );
        }
        if (isAligned(state.player, def)) {
          effects.push(<>Matches your Root Bone: learns ×{speed.toFixed(2)} speed</>);
        }

        const requiredRealm = REALMS.findIndex((r) => r.id === def.minRealmId);
        const requirements: Requirement[] = [];
        if (!learned) {
          requirements.push({ met: realmIndex >= requiredRealm, node: <>Realm: {REALMS[requiredRealm].name}</> });
          if (def.element && def.minMastery > 0) {
            const have = Math.floor(elementalMastery[def.element]);
            requirements.push({
              met: have >= def.minMastery,
              node: (
                <>
                  <ElementLabel id={def.element} /> mastery {def.minMastery} (you have {have})
                </>
              ),
            });
          }
          if (def.inheritanceOnly) {
            requirements.push({ met: false, node: <>Found only in an Inheritance Realm</> });
          }
        }

        return (
          <Card
            key={def.id}
            name={artName(state.player, def)}
            rarity={def.rarity}
            effects={effects}
            requirements={requirements}
          >
            {learned ? (
              <>
                {isEquipped ? (
                  <button onClick={() => onUnequip(def.id)}>Unequip</button>
                ) : full ? (
                  <p className="blocked">All {slots} slots are in use</p>
                ) : (
                  <button onClick={() => onEquip(def.id)}>Equip</button>
                )}

                {upgrading ? (
                  <p>Refining… {refineLeft} left</p>
                ) : upgradeBlocked ? (
                  <p className="blocked">
                    Refine to {REALMS[needs.targetTier]?.name ?? "—"} tier: {upgradeBlocked}
                  </p>
                ) : (
                  <button onClick={() => onUpgrade(def.id)}>
                    Refine to {REALMS[needs.targetTier].name} tier ({needs.stones} spirit stones,{" "}
                    {formatTime(needs.seconds / speed)})
                  </button>
                )}
              </>
            ) : (
              <>
                {progress > 0 && (
                  <div className="bar" role="progressbar" aria-valuenow={Math.round(percent)}>
                    <div className="bar-fill fill-progress" style={{ width: `${percent}%` }} />
                  </div>
                )}
                {isLearning ? (
                  <p>Learning… {remaining} left</p>
                ) : blocked ? null : (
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