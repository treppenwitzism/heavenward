import { CONFIG } from "./config";
import {
  ELEMENT_IDS,
  ELEMENTS,
  ROOT_BONE_TIERS,
  ROOT_GRADES,
  WEAPON_IDS,
  rootGrade,
  type ElementId,
} from "./definitions/innate";
import { pickWeighted, randomInt, type Rng } from "./rng";
import type { Character, PhysiqueState, SpiritualRoot } from "./types";
import { PHYSIQUES } from "./definitions/physique";

export function rollPhysique(rng: Rng): PhysiqueState {
  const physique = pickWeighted(PHYSIQUES, (p) => p.weight, rng);
  return {
    id: physique.id,
    comprehension: randomInt(physique.minComprehension, physique.maxComprehension, rng),
  };
}

export function rollCharacter(rng: Rng): Character {
  const grade = pickWeighted(ROOT_GRADES, (g) => g.weight, rng);
  const count = randomInt(grade.minElements, grade.maxElements, rng);

  const pool: ElementId[] = [...ELEMENT_IDS];
  const elements: ElementId[] = [];
  while (elements.length < count && pool.length > 0) {
    const pick = pickWeighted(pool, (id) => ELEMENTS[id].weight, rng);
    elements.push(pick);
    pool.splice(pool.indexOf(pick), 1);
  }

  const tier = pickWeighted(ROOT_BONE_TIERS, (t) => t.weight, rng);
  const weapon = WEAPON_IDS[Math.floor(rng() * WEAPON_IDS.length)];

  return {
    root: { gradeId: grade.id, elements },
    rootBone: { tierId: tier.id, weapon },
    physique: rollPhysique(rng),
  };
}

export function startingMastery(root: SpiritualRoot): Record<ElementId, number> {
  const base = rootGrade(root.gradeId).startingMastery;
  const mastery = Object.fromEntries(
    ELEMENT_IDS.map((id) => [id, 0]),
  ) as Record<ElementId, number>;
  root.elements.forEach((id, index) => {
    mastery[id] = index === 0 ? base : Math.round(base * CONFIG.secondaryMasteryFactor);
  });
  return mastery;
}