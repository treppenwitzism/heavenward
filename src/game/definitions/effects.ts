export type InjurySeverity = "minor" | "moderate" | "severe";

export interface EffectDef {
  id: string;
  name: string;
  group: "injury" | "blessing";
  severity: number;
  qiMultiplier: number;
  powerMultiplier: number;
  durationSeconds: number;
}

export const EFFECTS: readonly EffectDef[] = [
  { id: "injury_minor", name: "Minor Injury", group: "injury", severity: 1, qiMultiplier: 0.9, powerMultiplier: 0.9, durationSeconds: 600 },
  { id: "injury_moderate", name: "Moderate Injury", group: "injury", severity: 2, qiMultiplier: 0.75, powerMultiplier: 0.75, durationSeconds: 1800 },
  { id: "injury_severe", name: "Severe Injury", group: "injury", severity: 3, qiMultiplier: 0.55, powerMultiplier: 0.55, durationSeconds: 5400 },
  { id: "blessing_clarity", name: "Blessing of Clarity", group: "blessing", severity: 0, qiMultiplier: 1.25, powerMultiplier: 1, durationSeconds: 1800 },
  { id: "blessing_might", name: "Blessing of Might", group: "blessing", severity: 0, qiMultiplier: 1, powerMultiplier: 1.15, durationSeconds: 1800 },
];

export const INJURY_EFFECT_IDS: Record<InjurySeverity, string> = {
  minor: "injury_minor",
  moderate: "injury_moderate",
  severe: "injury_severe",
};

export function effectDef(id: string): EffectDef {
  const def = EFFECTS.find((e) => e.id === id);
  if (!def) throw new Error(`Unknown effect: ${id}`);
  return def;
}