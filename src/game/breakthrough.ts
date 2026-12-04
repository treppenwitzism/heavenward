import { REALMS, stageCost } from "./definitions/realms";
import { foundationQuality, foundationScore, type FoundationQuality } from "./foundation";
import { excessQi, isBreakthroughReady } from "./simulate";
import type { GameState } from "./types";

export interface FoundationPreview {
  excess: number;
  score: number;
  quality: FoundationQuality;
}

export function foundationPreview(state: GameState): FoundationPreview {
  const realm = REALMS[state.player.realmIndex];
  const peakCost = stageCost(realm, realm.stages.length - 1);
  const excess = excessQi(state);
  const score = foundationScore(excess, peakCost);
  return { excess, score, quality: foundationQuality(score) };
}

export function breakthrough(state: GameState, now: number): GameState | null {
  const { realmIndex } = state.player;
  if (!isBreakthroughReady(state) || realmIndex >= REALMS.length - 1) return null;

  const { score, quality } = foundationPreview(state);

  return {
    meta: state.meta,
    player: {
      ...state.player,
      realmIndex: realmIndex + 1,
      stageIndex: 0,
      qi: 0,
      temperingSeconds: 0,
      breakthroughs: [
        ...state.player.breakthroughs,
        {
          fromRealmId: REALMS[realmIndex].id,
          foundation: score,
          rewardMultiplier: quality.rewardMultiplier,
          at: now,
        },
      ],
    },
  };
}