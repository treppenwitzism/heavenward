import { ITEMS, type ItemCategory } from "../game/definitions/items";
import { equipBlockedReason } from "../game/equipment";
import { itemCount } from "../game/inventory";
import type { GameState } from "../game/types";
import { ItemLabel } from "./Labels";

const CATEGORIES: { id: ItemCategory; title: string }[] = [
  { id: "currency", title: "Currency" },
  { id: "equipment", title: "Equipment" },
  { id: "material", title: "Materials" },
  { id: "consumable", title: "Consumables" },
];

interface Props {
  state: GameState;
  onUse: (id: string) => void;
  onEquip: (id: string) => void;
  onDevGrant: () => void;
}

export function InventoryScreen({ state, onUse, onEquip, onDevGrant }: Props) {
  const owned = ITEMS.filter((item) => itemCount(state, item.id) > 0);

  return (
    <main className="screen">
      <section className="panel">
        <h1>Inventory</h1>
        {owned.length === 0 && <p>Nothing yet. Raids and expeditions will drop items.</p>}
      </section>

      {CATEGORIES.map(({ id, title }) => {
        const items = owned.filter((item) => item.category === id);
        if (items.length === 0) return null;
        return (
          <section className="panel" key={id}>
            <h2>{title}</h2>
            <ul className="items">
              {items.map((item) => {
                const blocked = item.equip ? equipBlockedReason(state, item.id) : null;
                return (
                  <li key={item.id}>
                    <strong><ItemLabel id={item.id} /></strong> × {itemCount(state, item.id).toLocaleString()}
                    {" — "}
                    {item.description}{" "}
                    {item.use && <button onClick={() => onUse(item.id)}>Use</button>}
                    {item.equip &&
                      (blocked ? (
                        <span className="blocked">{blocked}</span>
                      ) : (
                        <button onClick={() => onEquip(item.id)}>Equip</button>
                      ))}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {import.meta.env.DEV && (
        <button className="dev" onClick={onDevGrant}>
          Grant test items (dev only)
        </button>
      )}
    </main>
  );
}