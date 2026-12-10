import type { ItemAmount } from "../inventory";
import type { RaidRound } from "./raids";

export interface InheritanceLegacy {
    items: ItemAmount[];
    art?: string;
    bonus?: { qiRate?: number; qinggong?: number };
}

export interface InheritancePath {
    id: string;
    label: string;
    text: string;
    rounds: RaidRound[];
    legacy: InheritanceLegacy;
    ending: string;
}

export interface InheritanceDef {
    id: string;
    name: string;
    minRealmId: string;
    entrance: string;
    intro: string;
    trial: RaidRound[];
    paths: InheritancePath[];
    materials: ItemAmount[];
}

export const INHERITANCE_REALMS: readonly InheritanceDef[] = [
    {
        id: "sword_saint_cave",
        name: "The Sword Saint's Cave",
        minRealmId: "foundation",
        entrance:
            "PLACEHOLDER: Behind a waterfall you find a cave mouth, its walls scored with sword marks. A legacy waits inside.",
        intro: "PLACEHOLDER: A sword saint died here and left a trial for whoever follows. Choose how you will face it.",
        materials: [{ id: "spirit_stone", amount: 400 }],
        trial: [
            {
                label: "The Guardian Puppet",
                enemy: {
                    name: "Guardian Puppet",
                    power: 500,
                    element: null,
                    moves: ["Wooden Slash", "Hollow Thrust"],
                },
            },
            {
                label: "The Stone Disciple",
                recovery: 0.3,
                enemy: {
                    name: "Stone Disciple",
                    power: 700,
                    element: null,
                    moves: ["Granite Palm", "Crushing Step"],
                },
            },
        ],
        paths: [
            {
                id: "blade",
                label: "The Blade Trial",
                text: "Face the saint's echo in a duel. Reward: the saint's art, and spirit stones.",
                rounds: [
                    {
                        label: "The Saint's Echo",
                        recovery: 0.3,
                        enemy: {
                            name: "Saint's Echo",
                            title: "Remnant of a Sword Saint",
                            power: 1100,
                            element: null,
                            moves: ["Echoing Cut", "Moonlit Draw", "Heaven-Splitting Line"],
                        },
                    },
                ],
                legacy: {
                    items: [
                        { id: "spirit_stone", amount: 300 },
                        { id: "saint_resting_blade", amount: 1 },
                    ],
                    art: "saint_sword_echo",
                },
                ending: "PLACEHOLDER: The echo bows and fades. The saint's sword form settles into your hands.",
            },
            {
                id: "body",
                label: "The Body Trial",
                text: "Endure the monk who guards the lower hall. Reward: lasting lightness of step, and materials.",
                rounds: [
                    {
                        label: "The Iron Monk",
                        recovery: 0.3,
                        enemy: {
                            name: "Iron Monk",
                            power: 900,
                            element: null,
                            moves: ["Iron Fist", "Bell Strike"],
                            qinggong: 0.6,
                        },
                    },
                ],
                legacy: {
                    items: [
                        { id: "qi_pill", amount: 3 },
                        { id: "iron_monk_robe", amount: 1 },
                    ],
                    bonus: { qinggong: 0.1 },
                }, ending: "PLACEHOLDER: The monk lowers his fists. Something in your stride has changed for good.",
            },
        ],
    },
];

export function inheritanceDef(id: string): InheritanceDef {
    const def = INHERITANCE_REALMS.find((r) => r.id === id);
    if (!def) throw new Error(`Unknown inheritance realm: ${id}`);
    return def;
}