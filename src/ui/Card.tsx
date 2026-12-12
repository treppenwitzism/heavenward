import type { ReactNode } from "react";

export interface Requirement {
  met: boolean;
  node: ReactNode;
}

interface Props {
  name: string;
  rarity: string;         
  rarityLabel?: string;   
  description?: ReactNode; 
  effects: ReactNode[];    
  requirements?: Requirement[];
  children?: ReactNode;   
}

export function Card({ name, rarity, rarityLabel, description, effects, requirements = [], children }: Props) {
  return (
    <section className="panel card">
      <h2 className="card-name">{name}</h2>
      <p className={`card-rarity rarity-${rarity}`}>{rarityLabel ?? rarity}</p>
      {description && <p className="card-description">{description}</p>}

      <ul className="card-lines">
        {effects.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>

      {requirements.length > 0 && (
        <ul className="card-lines card-requirements">
          {requirements.map((req, i) => (
            <li key={i} className={req.met ? "req-met" : "blocked"}>
              {req.node}
            </li>
          ))}
        </ul>
      )}

      {children}
    </section>
  );
}