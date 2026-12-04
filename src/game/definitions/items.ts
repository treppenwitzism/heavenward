import { ELEMENT_IDS, ELEMENTS, type ElementId } from "./innate";

export type ItemCategory = "currency" | "material" | "consumable";

export type ConsumableUse =
    | { kind: "qi"; seconds: number }
    | { kind: "spirit"; amount: number }

    export interface ItemDef {
    id: string;
    name: string;
    category: ItemCategory;
    description: string;
    use?: ConsumableUse;
    }

export const SPIRIT_STONE = "spirit_stone";
export const SPIRIT_HERB = "spirit_herb";
export const essenceId = (elementId: ElementId) => `essence_${elementId}`;

const essences: ItemDef[] = ELEMENT_IDS.map((element) => ({
    id: essenceId(element),
    name: `${ELEMENTS[element].name} Essence`,
    category: "material",
    description: "Condensed elemental energy, used to refine techniques.",
}));

export const ITEMS: readonly ItemDef[] = [
    {
        id: SPIRIT_STONE,
        name: "Spirit Stone",
        category: "currency",
        description: "Crystallize Qi. The common currency of the cultivation world.",
    },
    {
        id: SPIRIT_HERB,
        name: "Spirit Herb",
        category: "material",
        description: "A common herb rich in spiritual energy.",
    },
    ...essences,
    {
        id: "qi_pill",
        name: "Qi Gathering Pill",
        category: "consumable",
        description: "Instantly grants 10 minutes of cultivation.",
        use: { kind: "qi", seconds: 600 },
    },
    {
        id: "calming_incense",
        name: "Calming Incense",
        category: "consumable",
        description: "Restores 10 Spirit.",
        use: { kind: "spirit", amount: 10 },
    },
];

export function itemDef(id: string): ItemDef {
    const item = ITEMS.find((i) => i.id === id);
    if (!item) throw new Error(`Unknown item id: ${id}`);
    return item;
}
