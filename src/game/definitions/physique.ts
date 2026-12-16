export type PhysiqueRarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "prismatic";

export type PhysiqueId =
    | "mortal_frame"
    | "steady_mind"
    | "quick_wit"
    | "lotus_heart"
    | "clear_sky_mind"
    | "azure_dragon_bone"
    | "nine_yin_vessel"
    | "heavenly_insight"
    | "primordial_chaos"
    | "dao_embracing";

export interface PhysiqueDef {
    id: PhysiqueId;
    name: string;
    rarity: PhysiqueRarity;
    weight: number; 
    minComprehension: number;
    maxComprehension: number;
    rootMultiplier: number; 
    boneMultiplier: number; 
    description: string;
}

export const PHYSIQUES: readonly PhysiqueDef[] = [
    {
        id: "mortal_frame", name: "Mortal Frame", rarity: "common", weight: 45, minComprehension: 20, maxComprehension: 30, rootMultiplier: 1, boneMultiplier: 1,
        description: "An unremarkable body and an unremarkable mind."
    },
    {
        id: "steady_mind", name: "Steady Mind", rarity: "common", weight: 25, minComprehension: 30, maxComprehension: 40, rootMultiplier: 1, boneMultiplier: 1,
        description: "Calm and patient. Understanding comes slowly but surely."
    },
    {
        id: "quick_wit", name: "Quick Wit", rarity: "uncommon", weight: 12, minComprehension: 40, maxComprehension: 50, rootMultiplier: 1, boneMultiplier: 1,
        description: "You grasp an idea the first time it is told."
    },
    {
        id: "lotus_heart", name: "Lotus Heart", rarity: "uncommon", weight: 8, minComprehension: 45, maxComprehension: 55, rootMultiplier: 1, boneMultiplier: 1,
        description: "A heart as open as a lotus. Truths settle in easily."
    },
    {
        id: "clear_sky_mind", name: "Clear-Sky Mind", rarity: "rare", weight: 5, minComprehension: 60, maxComprehension: 70, rootMultiplier: 1, boneMultiplier: 1,
        description: "A mind without clouds. Few things stay hidden from it."
    },
    {
        id: "azure_dragon_bone", name: "Azure Dragon Bone", rarity: "rare", weight: 2.5, minComprehension: 35, maxComprehension: 45, rootMultiplier: 1, boneMultiplier: 1.25,
        description: "Dragon-blooded bones that remember every motion."
    },
    {
        id: "nine_yin_vessel", name: "Nine-Yin Vessel", rarity: "rare", weight: 1.5, minComprehension: 40, maxComprehension: 50, rootMultiplier: 1.2, boneMultiplier: 1,
        description: "A vessel that drinks in cold Qi as the night drinks light."
    },
    {
        id: "heavenly_insight", name: "Heavenly Insight Physique", rarity: "epic", weight: 0.7, minComprehension: 80, maxComprehension: 90, rootMultiplier: 1, boneMultiplier: 1,
        description: "The heavens themselves seem to whisper to you."
    },
    {
        id: "primordial_chaos", name: "Primordial Chaos Physique", rarity: "legendary", weight: 0.2, minComprehension: 70, maxComprehension: 80, rootMultiplier: 1.15, boneMultiplier: 1.15,
        description: "A body from before the elements were divided."
    },
    {
        id: "dao_embracing", name: "Dao-Embracing Physique", rarity: "prismatic", weight: 0.1, minComprehension: 95, maxComprehension: 100, rootMultiplier: 1.3, boneMultiplier: 1.3,
        description: "The Dao itself seems to lean toward you."
    },
];

export function physiqueDef(id: PhysiqueId): PhysiqueDef {
    const def = PHYSIQUES.find((p) => p.id === id);
    if (!def) throw new Error(`Unknown physique: ${id}`);
    return def;
}

const COMPREHENSION_RANKS = [
    { min: 85, name: "Peerless" },
    { min: 70, name: "Brilliant" },
    { min: 55, name: "Keen" },
    { min: 40, name: "Sharp" },
    { min: 25, name: "Average" },
    { min: 0, name: "Dull" },
];

export function comprehensionRank(value: number): string {
    return (COMPREHENSION_RANKS.find((r) => value >= r.min) ?? COMPREHENSION_RANKS[5]).name;
}