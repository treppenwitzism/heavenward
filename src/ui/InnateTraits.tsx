import {
  masteryRank,
  rootBoneTier,
  rootGrade,
} from "../game/definitions/innate";
import type { GameState } from "../game/types";
import { ElementLabel, WeaponLabel } from "./Labels";
import { comprehensionRank } from "../game/definitions/physique";
import { physiqueOf, rootMultiplier } from "../game/physique";

export function InnateTraits({ state }: { state: GameState }) {
  const { root, rootBone, elementalMastery } = state.player;
  const grade = rootGrade(root.gradeId);
  const tier = rootBoneTier(rootBone.tierId);
  const { def, comprehension } = physiqueOf(state.player);

  return (
    <>
      <h2>Spiritual Root</h2>
      <p>
        {grade.name} Root — Qi rate ×{(grade.cultivationMultiplier * rootMultiplier(state.player)).toFixed(2)}
      </p>
      <ul>
        {root.elements.map((id, index) => (
          <li key={id}>
            <ElementLabel id={id} />
            {index === 0 && " (primary)"} — mastery {elementalMastery[id]} (
            {masteryRank(elementalMastery[id])})
          </li>
        ))}
      </ul>

      <h2>Root Bone</h2>
      <p>
        {tier.name} Root Bone — <WeaponLabel id={rootBone.weapon} /> alignment
      </p>
      <p>
        Learning ×{tier.learningEfficiency.toFixed(2)}, External Technique power +
        {Math.round(tier.powerBonus * 100)}%
      </p>
      <h2>Physique</h2>
      <p>
        <span className={`rarity-${def.rarity}`}>{def.name}</span> — {def.description}
      </p>
      <p>
        Comprehension {comprehension} ({comprehensionRank(comprehension)})
      </p>
      {(def.rootMultiplier !== 1 || def.boneMultiplier !== 1) && (
        <p>
          {def.rootMultiplier !== 1 && `Spirit Root effects ×${def.rootMultiplier.toFixed(2)}`}
          {def.rootMultiplier !== 1 && def.boneMultiplier !== 1 && ", "}
          {def.boneMultiplier !== 1 && `Root Bone effects ×${def.boneMultiplier.toFixed(2)}`}
        </p>
      )}
    </>
  );
}