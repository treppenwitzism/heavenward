import { describe, expect, it } from "vitest";
import { externalTechniqueDef } from "./definitions/externalTechniques";
import {
  advanceExternalTechniques,
  artQiCost,
  artTier,
  artUpgradeBlockedReason,
  artUpgradeNeeds,
  startUpgradeExternal,
  upgradesOf,
} from "./externalTechniques";
import { addItems, itemCount } from "./inventory";
import { createInitialState } from "./state";
import { TEST_CHARACTER } from "./testing";
import type { GameState } from "./types";

const def = externalTechniqueDef("basic_sword");

function ready(opts: { realm?: number; uses?: number; stones?: number } = {}): GameState {
  const s = createInitialState(0, TEST_CHARACTER);
  const withArt: GameState = {
    ...s,
    player: {
      ...s.player,
      realmIndex: opts.realm ?? 1,
      external: {
        ...s.player.external,
        learned: ["basic_sword"],
        equipped: ["basic_sword"],
        uses: { basic_sword: opts.uses ?? 25 },
      },
    },
  };
  return addItems(withArt, [{ id: "spirit_stone", amount: opts.stones ?? 1_000_000 }]);
}

describe("art upgrades", () => {
  it("are allowed when every requirement is met", () => {
    expect(artUpgradeBlockedReason(ready(), def)).toBeNull();
  });

  it("need the target realm", () => {
    expect(artUpgradeBlockedReason(ready({ realm: 0 }), def)).toContain("Requires");
  });

  it("need enough battle uses", () => {
    expect(artUpgradeBlockedReason(ready({ uses: 3 }), def)).toContain("Use it in battle");
  });

  it("need the spirit stones", () => {
    expect(artUpgradeBlockedReason(ready({ stones: 0 }), def)).toContain("spirit stones");
  });

  it("spend the stones up front and allow only one refinement at a time", () => {
    const s = ready();
    const before = itemCount(s, "spirit_stone");
    const started = startUpgradeExternal(s, "basic_sword")!;
    expect(before - itemCount(started, "spirit_stone")).toBe(artUpgradeNeeds(s.player, def).stones);
    expect(started.player.external.upgradingId).toBe("basic_sword");
    expect(artUpgradeBlockedReason(started, def)).toContain("refined");
  });

  it("raise the tier and the Qi cost when the refinement finishes", () => {
    const started = startUpgradeExternal(ready(), "basic_sword")!;
    const seconds = artUpgradeNeeds(started.player, def).seconds;
    const external = advanceExternalTechniques(started.player, seconds * 10);
    const player = { ...started.player, external };

    expect(external.upgradingId).toBeNull();
    expect(upgradesOf(player, "basic_sword")).toBe(1);
    expect(artTier(player, def)).toBe(1);
    expect(artQiCost(player, def)).toBe(def.qiCost * 4);
  });

  it("need more uses for each further upgrade", () => {
    const player = { ...ready().player, external: { ...ready().player.external, tiers: { basic_sword: 1 } } };
    expect(artUpgradeNeeds(player, def).usesNeeded).toBe(50);
  });
});