import { CONFIG } from "../game/config";
import {
  EXTERNAL_TECHNIQUES,
  externalTechniqueDef,
} from "../game/definitions/externalTechniques";
import {
  externalLearnBlockedReason,
  externalLearnSpeed,
  externalPowerContribution,
  isAligned,
  artName,
  artQiCost,
  artTier,
  artUpgradeBlockedReason,
  artUpgradeNeeds,
} from "../game/externalTechniques";
import type { GameState } from "../game/types";
import { formatTime } from "./format";
import { ElementLabel, WeaponLabel } from "./Labels";
import { REALMS } from "../game/definitions/realms";

interface Props {
  state: GameState;
  onLearn: (id: string) => void;
  onEquip: (id: string) => void;
  onUnequip: (id: string) => void;
  onUpgrade: (id: string) => void;
}

export function ExternalTechniquesScreen({ state, onLearn, onEquip, onUnequip, onUpgrade }: Props) {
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
        const gap = Math.max(0, state.player.realmIndex - tier);
        const strength = CONFIG.battleArtDecay ** gap;
        const needs = artUpgradeNeeds(state.player, def);
        const upgradeBlocked = artUpgradeBlockedReason(state, def);
        const upgrading = external.upgradingId === def.id;
        const refineLeft = formatTime((needs.seconds - (external.upgradeProgress?.[def.id] ?? 0)) / speed);

        return (
          <section className="panel" key={def.id}>
            <h2>{artName(state.player, def)}</h2>
            <p>
              {def.rarity} · <WeaponLabel id={def.weapon} /> ·{" "}
              {def.element ? <ElementLabel id={def.element} /> : "Neutral"} · Power +
              {(power * 100).toFixed(1)}%
            </p>
            <p>
              {REALMS[tier].name} art · Costs {artQiCost(state.player, def)} Qi
              {gap > 0 && (
                <span className="blocked">
                  {" "}
                  · Outgrown by {gap} realm{gap === 1 ? "" : "s"}: {Math.round(strength * 100)}% damage
                </span>
              )}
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
            {learned && (
              <>
                {upgrading ? (
                  <p>Refining… {refineLeft} left</p>
                ) : upgradeBlocked ? (
                  <p className="blocked">Refine to {REALMS[needs.targetTier]?.name ?? "—"} tier: {upgradeBlocked}</p>
                ) : (
                  <button onClick={() => onUpgrade(def.id)}>
                    Refine to {REALMS[needs.targetTier].name} tier ({needs.stones} spirit stones,{" "}
                    {formatTime(needs.seconds / speed)})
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