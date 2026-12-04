import { describe, expect, it } from "vitest";
import { REALMS, stageCost } from "./realms";

const costs = (i: number) =>
  REALMS[i].stages.map((_, s) => stageCost(REALMS[i], s));

describe("stage costs match GDD section 2.1", () => {
  it("Qi Refining", () => {
    expect(costs(0)).toEqual([100, 125, 150, 175, 200, 225, 250, 275, 300]);
  });
  it("Foundation Establishment", () => {
    expect(costs(1)).toEqual([800, 1000, 1200, 1400]);
  });
  it("Soul Formation", () => {
    expect(costs(4)).toEqual([409600, 512000, 614400, 716800]);
  });
});