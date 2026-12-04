export interface PlayerState {
  realmIndex: number;   // index into REALMS
  stageIndex: number;   // index into that realm's stages
  qi: number;           // current Qi (spendable / stage progress)
  lifetimeQi: number;   // total ever gathered (the "Cultivation" attribute)
}

export interface MetaState {
  saveVersion: number;
  lastSimulatedAt: number; // ms timestamp (Date.now())
}

export interface GameState {
  player: PlayerState;
  meta: MetaState;
}