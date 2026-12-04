// Provisional values
export const CONFIG = {
    qiBaseRate: 1.0,            // Qi per second, before multipliers
    stageCostStep: 0.25,        // +25% of base per subdivision step
    realmCostMultiplier: 8,     // x8 between major realms
    offlineCapHours: 8,
    foundationK: 2,             // bigger = tempering needs more excess Qi
    realmRateMultiplier: 3,     // base Qi/s multiplier per major realm
    foundationRateScale: 0.25,  // breakthrough reward -> permanent rate bonus
} as const;