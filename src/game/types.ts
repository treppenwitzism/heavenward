import type {
  ElementId,
  RootBoneTierId,
  RootGradeId,
  WeaponId,
} from "./definitions/innate";

export interface SpiritualRoot {
  gradeId: RootGradeId;
  elements: ElementId[]; // elements[0] is the primary element
}

export interface RootBone {
  tierId: RootBoneTierId;
  weapon: WeaponId;
}

export interface Character {
  root: SpiritualRoot;
  rootBone: RootBone;
}

export interface BreakthroughRecord {
  fromRealmId: string;
  foundation: number;       
  rewardMultiplier: number;  
  at: number;               
}

export interface PlayerState {
  realmIndex: number;
  stageIndex: number;
  qi: number;
  lifetimeQi: number;
  breakthroughs: BreakthroughRecord[];
  spirit: number;
  temperingSeconds: number;
  root: SpiritualRoot;
  rootBone: RootBone;
  elementalMastery: Record<ElementId, number>;
}

export interface MetaState {
  saveVersion: number;
  lastSimulatedAt: number; // (Date.now())
  awakened: boolean;    
}

export interface GameState {
  player: PlayerState;
  meta: MetaState;
}