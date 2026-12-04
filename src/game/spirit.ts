import { CONFIG } from "./config";

export interface SpiritBand {
  name: string;
  rateMultiplier: number;
}

const BANDS = [
  { min: 80, name: "Clear", rateMultiplier: 1 },
  { min: 60, name: "Steady", rateMultiplier: 1 },
  { min: 40, name: "Uneasy", rateMultiplier: 1 },
  { min: 20, name: "Turbulent", rateMultiplier: 0.9 },
  { min: 1, name: "Inner Demon Pressure", rateMultiplier: 0.7 },
  { min: 0, name: "Heart Demon Crisis", rateMultiplier: 0.7 },
];

export function spiritBand(spirit: number): SpiritBand {
  const band = BANDS.find((b) => spirit >= b.min) ?? BANDS[BANDS.length - 1];
  return { name: band.name, rateMultiplier: band.rateMultiplier };
}

export function spiritRateMultiplier(spirit: number): number {
  return spiritBand(spirit).rateMultiplier;
}

export function totalSpiritDrain(temperingSeconds: number): number {
  const blocks = temperingSeconds / CONFIG.spiritBlockSeconds;
  const flat = CONFIG.spiritFlatBlocks;
  if (blocks <= flat) return blocks;
  const extra = blocks - flat;
  return flat + extra + (CONFIG.spiritRampPerBlock / 2) * extra * extra;
}

export function advanceSpirit(
  spirit: number,
  temperingBefore: number,
  elapsedSec: number,
  temperingSec: number,
): number {
  const restingSec = elapsedSec - temperingSec;
  let next = Math.min(CONFIG.spiritMax, spirit + restingSec * CONFIG.spiritRegenPerSecond);

  const drain =
    totalSpiritDrain(temperingBefore + temperingSec) - totalSpiritDrain(temperingBefore);
  if (next > CONFIG.spiritDrainFloor) {
    next = Math.max(CONFIG.spiritDrainFloor, next - drain);
  }
  return next;
}