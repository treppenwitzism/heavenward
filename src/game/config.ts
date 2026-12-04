// Provisional values
export const CONFIG = {
  qiBaseRate: 1.0,            // Qi per second, before multipliers
  stageCostStep: 0.25,        // +25% of base per subdivision step
  realmCostMultiplier: 8,     // x8 between major realms
  offlineCapHours: 8,
} as const;