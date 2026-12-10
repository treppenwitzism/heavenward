import { ELEMENT_IDS, ELEMENTS, type ElementId } from "./innate";

export type ItemCategory = "currency" | "material" | "consumable" | "equipment";

export type ConsumableUse =
    | { kind: "qi"; seconds: number }
    | { kind: "spirit"; amount: number }

export const EQUIP_SLOTS = ["weapon", "attire", "accessory", "treasure"] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

export const EQUIP_SLOT_NAMES: Record<EquipSlot, string> = {
    weapon: "Weapon",
    attire: "Attire",
    accessory: "Accessory",
    treasure: "Treasure",
};

export interface ItemDef {
    id: string;
    name: string;
    category: ItemCategory;
    description: string;
    use?: ConsumableUse;
    equip?: { slot: EquipSlot; powerBonus: number; minRealmId: string };
    battleUse?: { kind: "heal"; fraction: number };
    qinggong?: number;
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

function gear(
    id: string,
    name: string,
    slot: EquipSlot,
    powerBonus: number,
    minRealmId: string,
    flavor: string,
    qinggong?: number,
): ItemDef {
    return {
        id,
        name,
        category: "equipment",
        description:
            `${flavor} +${Math.round(powerBonus * 100)}% Power.` +
            (qinggong ? ` +${Math.round(qinggong * 100)}% Qinggong.` : ""),
        equip: { slot, powerBonus, minRealmId },
        ...(qinggong ? { qinggong } : {}),
    };
}

export const ITEMS: readonly ItemDef[] = [
    {
        id: SPIRIT_STONE,
        name: "Spirit Stone",
        category: "currency",
        description: "Crystallized Qi. The common currency of the cultivation world.",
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
    {
        id: "mending_pill",
        name: "Mending Pill",
        category: "consumable",
        description: "Restores 35% of your HP during a fight.",
        battleUse: { kind: "heal", fraction: 0.35 },
    },

    gear("iron_sword", "Iron Sword", "weapon", 0.06, "qi_refining", "A plain blade of tempered iron."),
    gear("spirit_iron_saber", "Spirit Iron Saber", "weapon", 0.12, "foundation", "Iron veined with spirit ore."),
    gear("azure_pillar_spear", "Azure Pillar Spear", "weapon", 0.2, "core_formation", "A spear that hums with river Qi."),
    gear("linen_robe", "Linen Robe", "attire", 0.04, "qi_refining", "Simple robes worn by new disciples."),
    gear("beast_hide_armor", "Beast Hide Armor", "attire", 0.1, "foundation", "Cured hide from a spirit beast."),
    gear("spirit_silk_robe", "Spirit Silk Robe", "attire", 0.16, "core_formation", "Woven silk that turns aside blows.", 0.12),
    gear("jade_bracelet", "Jade Bracelet", "accessory", 0.05, "qi_refining", "A smooth jade band."),
    gear("spirit_jade_ring", "Spirit Jade Ring", "accessory", 0.1, "foundation", "A ring that steadies the breath."),
    gear("spirit_gathering_pendant", "Spirit Gathering Pendant", "treasure", 0.08, "foundation", "Draws loose Qi toward its wearer."),
    gear("ancient_relic_shard", "Ancient Relic Shard", "treasure", 0.15, "core_formation", "A fragment of something very old."),
    gear("saint_resting_blade", "Saint's Resting Blade", "weapon", 0.14, "foundation", "A sword that has not left its sheath in a century."),
    gear("iron_monk_robe", "Iron Monk's Robe", "attire", 0.12, "foundation", "Heavy robes, worn thin at the knees from long kneeling."),
];

export function itemDef(id: string): ItemDef {
    const item = ITEMS.find((i) => i.id === id);
    if (!item) throw new Error(`Unknown item id: ${id}`);
    return item;
}
