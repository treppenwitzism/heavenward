import { CONFIG } from "./config";
import type { BreakthroughRecord } from "./types";

export function foundationScore(excessQi: number, peakStageCost: number): number {
  const x = excessQi / (CONFIG.foundationK * peakStageCost);
  return Math.round(100 * (1 - Math.exp(-x)));
}

export interface FoundationQuality {
  name: string;
  rewardMultiplier: number;
}

const QUALITY_BANDS = [
  { min: 0, name: "Fragile", rewardMultiplier: 1.0 },
  { min: 20, name: "Stable", rewardMultiplier: 1.1 },
  { min: 40, name: "Solid", rewardMultiplier: 1.25 },
  { min: 60, name: "Profound", rewardMultiplier: 1.45 },
  { min: 80, name: "Flawless", rewardMultiplier: 1.7 },
  { min: 100, name: "Perfect", rewardMultiplier: 2.0 },
];

export function foundationQuality(score: number): FoundationQuality {
  let result = QUALITY_BANDS[0];
  for (const band of QUALITY_BANDS) {
    if (score >= band.min) result = band;
  }
  return { name: result.name, rewardMultiplier: result.rewardMultiplier };
}

export function foundationRateMultiplier(records: BreakthroughRecord[]): number {
  const bonus = records.reduce(
    (sum, r) => sum + (r.rewardMultiplier - 1) * CONFIG.foundationRateScale,
    0,
  );
  return 1 + bonus;
}