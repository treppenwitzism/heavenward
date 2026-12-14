import { describe, expect, it } from "vitest";
import { rollCharacter } from "./character";
import { startBattle } from "./combat";
import { SECT_RANKS } from "./definitions/sects";
import { realmPower } from "./power";
import { createRng } from "./rng";
import { joinSect } from "./sects";
import { settleSpar, sparBlockedReason, sparEnemy, sparWins } from "./spar";
import { createInitialState } from "./state";

const SECT = "azure_cloud_pavilion";
const fresh = () => createInitialState(0, rollCharacter(createRng(7)));
const target = (rank: number) => ({ sectId: SECT, rank });

describe("the spar ladder", () => {
  it("starts at the outer disciple and unlocks one step per win", () => {
    const state = fresh();
    expect(sparBlockedReason(state, SECT, 0)).toBeNull();
    expect(sparBlockedReason(state, SECT, 1)).toContain(SECT_RANKS[0].name);

    const won = settleSpar(state, target(0), "victory", null).state;
    expect(sparWins(won, SECT, 0)).toBe(1);
    expect(sparBlockedReason(won, SECT, 1)).toBeNull();
  });

  it("a loss unlocks nothing but still starts the rematch cooldown", () => {
    const lost = settleSpar(fresh(), target(0), "defeat", null).state;
    expect(sparWins(lost, SECT, 0)).toBe(0);
    expect(sparBlockedReason(lost, SECT, 1)).not.toBeNull();
    expect(sparBlockedReason(lost, SECT, 0)).toContain("Rest");
  });

  it("opponents get stronger, and the Elder is above the sect's realm", () => {
    for (let r = 1; r < SECT_RANKS.length; r++) {
      expect(sparEnemy(SECT, r).power).toBeGreaterThan(sparEnemy(SECT, r - 1).power);
    }
    expect(sparEnemy(SECT, 3).power).toBeGreaterThan(realmPower(0, 0));
    expect(sparEnemy(SECT, 0).power).toBeLessThan(realmPower(0, 0));
  });
});

describe("sparring as a member", () => {
  const member = () => joinSect(fresh(), SECT, 0, 1)!;

  it("can fight your own rank and the one above, no further", () => {
    expect(sparBlockedReason(member(), SECT, 1)).toBeNull();
    expect(sparBlockedReason(member(), SECT, 2)).not.toBeNull();
  });

  it("a win pays contribution", () => {
    const before = member().player.sects.membership!;
    const after = settleSpar(member(), target(0), "victory", null).state.player.sects.membership!;
    expect(after.points).toBeGreaterThan(before.points);
    expect(after.earned).toBeGreaterThan(before.earned);
  });

  it("an outsider earns no contribution", () => {
    const after = settleSpar(fresh(), target(0), "victory", null).state;
    expect(after.player.sects.membership).toBeNull();
  });
});

describe("the spar battle", () => {
  it("is an interactive battle you can flee from", () => {
    const next = startBattle(fresh(), { kind: "spar", sectId: SECT, rank: 0, seed: 5 }, 9)!;
    const battle = next.player.battle!;
    expect(battle.canFlee).toBe(true);
    expect(battle.title).toContain("Spar");
    expect(battle.rounds).toHaveLength(1);
  });
});