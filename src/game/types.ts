export interface BreakthroughRecord {
  fromRealmId: string;
  foundation: number;        // 0-100 score at the moment of breakthrough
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
}

export interface MetaState {
  saveVersion: number;
  lastSimulatedAt: number; // (Date.now())
}

export interface GameState {
  player: PlayerState;
  meta: MetaState;
}