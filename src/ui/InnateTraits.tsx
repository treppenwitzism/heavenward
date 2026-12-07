import {
  masteryRank,
  rootBoneTier,
  rootGrade,
} from "../game/definitions/innate";
import type { GameState } from "../game/types";
import { ElementLabel, WeaponLabel } from "./Labels";

export function InnateTraits({ state }: { state: GameState }) {
  const { root, rootBone, elementalMastery } = state.player;
  const grade = rootGrade(root.gradeId);
  const tier = rootBoneTier(rootBone.tierId);

  return (
    <>
      <h2>Spiritual Root</h2>
      <p>
        {grade.name} Root — Qi rate ×{grade.cultivationMultiplier.toFixed(2)}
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
    </>
  );
}