import { INJURY_EFFECT_IDS, effectDef, type InjurySeverity } from "./definitions/effects";
import type { ActiveEffect, GameState } from "./types";
import { CONFIG } from "./config";
import { isResting } from "./rest";

export function effectQiMultiplier(effects: ActiveEffect[]): number {
  return effects.reduce((product, e) => product * effectDef(e.id).qiMultiplier, 1);
}

export function effectPowerMultiplier(effects: ActiveEffect[]): number {
  return effects.reduce((product, e) => product * effectDef(e.id).powerMultiplier, 1);
}

export function currentInjury(effects: ActiveEffect[]): ActiveEffect | undefined {
  return effects.find((e) => effectDef(e.id).group === "injury");
}

export function addInjury(state: GameState, severity: InjurySeverity): GameState {
  const def = effectDef(INJURY_EFFECT_IDS[severity]);
  const existing = currentInjury(state.player.effects);
  if (existing && effectDef(existing.id).severity > def.severity) return state;

  const others = state.player.effects.filter((e) => e !== existing);
  return {
    ...state,
    player: {
      ...state.player,
      effects: [...others, { id: def.id, remainingSeconds: def.durationSeconds }],
    },
  };
}

export function effectTickRate(state: GameState, effect: ActiveEffect): number {
  return effectDef(effect.id).group === "injury" && isResting(state.player)
    ? CONFIG.restRecoveryFactor
    : 1;
}