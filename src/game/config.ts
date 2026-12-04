// Provisional values
export const CONFIG = {
    qiBaseRate: 1.0,            // Qi per second, before multipliers
    stageCostStep: 0.25,        // +25% of base per subdivision step
    realmCostMultiplier: 8,     // x8 between major realms
    offlineCapHours: 8,
    foundationK: 2,             // bigger = tempering needs more excess Qi
    realmRateMultiplier: 3,     // base Qi/s multiplier per major realm
    foundationRateScale: 0.25,  // breakthrough reward -> permanent rate bonus
    spiritMax: 100,
    spiritRegenPerSecond: 1 / 300,  // +1 per 5 minutes while not waiting
    spiritDrainFloor: 10,       // drain never pushes Spirit below this
    spiritBlockSeconds: 1800,   // base drain: 1 Spirit per 30 minutes
    spiritFlatBlocks: 4,        // first 2 hours drain at the base rate
    spiritRampPerBlock: 0.5,    // after that, +0.5 Spirit per extra block
    secondaryMasteryFactor: 0.5,    // extra root elements start at this share of mastery
    nonInnateLearnFactor: 0.5,  // learning speed for techniques outside your root's elements
    masteryMax: 100,
    techniqueMaxRank: 5,
    techniqueRankBonusFactor: 0.25
} as const;