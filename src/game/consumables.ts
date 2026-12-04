import { CONFIG } from "./config";
import { itemDef } from "./definitions/items";
import { spendItems } from "./inventory";
import { cultivationRate } from "./simulate";
import type { GameState } from "./types";

export function consumeItem(state: GameState, id: string): GameState | null {
  const use = itemDef(id).use;
  if (!use) return null;
  if (use.kind === "spirit" && state.player.spirit >= CONFIG.spiritMax) return null;

  const spent = spendItems(state, [{ id, amount: 1 }]);
  if (!spent) return null;

  if (use.kind === "qi") {
    const gain = cultivationRate(spent) * use.seconds;
    return {
      ...spent,
      player: {
        ...spent.player,
        qi: spent.player.qi + gain,
        lifetimeQi: spent.player.lifetimeQi + gain,
      },
    };
  }

  return {
    ...spent,
    player: {
      ...spent.player,
      spirit: Math.min(CONFIG.spiritMax, spent.player.spirit + use.amount),
    },
  };
}