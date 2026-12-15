export type PlaceKind = "village" | "cave" | "ruin" | "shrine";

export interface PlaceDef {
    id: string;
    kind: PlaceKind;
    name: string;
    region: string;
    description: string;
    startsKnown: boolean;
    gear?: string[];
    arts?: string[];
}

export const PLACES: readonly PlaceDef[] = [
    {
        id: "willow_ford", kind: "village", name: "Willow Ford", region: "eastern_vale", startsKnown: true,
        description: "PLACEHOLDER: A quiet river village where travellers stop to trade and trade stories."
    },
    {
        id: "echoing_cave", kind: "cave", name: "Echoing Cave", region: "eastern_vale", startsKnown: false, gear: ["spirit_silk_robe"],
        description: "PLACEHOLDER: A cave whose walls hum with old Qi."
    },
    {
        id: "weeping_willow_shrine", kind: "shrine", name: "Weeping Willow Shrine", region: "eastern_vale", startsKnown: false,
        description: "PLACEHOLDER: A forgotten shrine under a great willow."
    },
    {
        id: "stonebridge", kind: "village", name: "Stonebridge", region: "southern_wilds", startsKnown: true,
        description: "PLACEHOLDER: A market village built around an ancient stone bridge."
    },
    {
        id: "broken_watchtower", kind: "ruin", name: "Broken Watchtower", region: "southern_wilds", startsKnown: false,
        description: "PLACEHOLDER: The ruin of a border tower, long since abandoned."
    },
    {
        id: "frostgate_hamlet", kind: "village", name: "Frostgate Hamlet", region: "northern_peaks", startsKnown: true,
        description: "PLACEHOLDER: A hardy hamlet at the foot of the high passes."
    },
    {
        id: "frozen_hollow", kind: "cave", name: "Frozen Hollow", region: "northern_peaks", startsKnown: false,
        description: "PLACEHOLDER: An ice cave where the cold seems to listen."
    },
];

export function placeDef(id: string): PlaceDef {
    const place = PLACES.find((p) => p.id === id);
    if (!place) throw new Error(`Unknown place: ${id}`);
    return place;
}

export interface VillageGood {
    itemId: string;
    amount: number;
    price: number;
}

export const VILLAGE_GOODS: readonly VillageGood[] = [
    { itemId: "qi_pill", amount: 1, price: 25 },
    { itemId: "calming_incense", amount: 1, price: 35 },
    { itemId: "spirit_herb", amount: 10, price: 18 },
    { itemId: "mending_pill", amount: 1, price: 30 },
];