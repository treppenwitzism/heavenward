import { ELEMENTS, WEAPON_NAMES, type ElementId, type WeaponId } from "../game/definitions/innate";
import { itemDef } from "../game/definitions/items";
import { Icon } from "./Icon";
import { iconUrl } from "./iconFiles";

export function ElementLabel({ id }: { id: ElementId }) {
    return (
        <span className="label">
            <Icon group="elements" id={id} size={16} />
            {ELEMENTS[id].name}
        </span>
    );
}

export function WeaponLabel({ id }: { id: WeaponId }) {
    return (
        <span className="label">
            <Icon group="weapons" id={id} size={32} scale={1} />
            {WEAPON_NAMES[id]}
        </span>
    );
}

export function ItemLabel({ id, amount }: { id: string; amount?: number }) {
    const group = iconUrl("items", id) ? "items" : "gear";
    return (
        <span className="label">
            <Icon group={group} id={id} size={32} scale={1} />
            {amount !== undefined && `${amount} × `}
            {itemDef(id).name}
        </span>
    );
}

export function ItemList({ items }: { items: { id: string; amount: number }[] }) {
    return (
        <>
            {items.map((r, i) => (
                <span key={`${r.id}-${i}`}>
                    <ItemLabel id={r.id} amount={r.amount} />
                    {i < items.length - 1 && ", "}
                </span>
            ))}
        </>
    );
}