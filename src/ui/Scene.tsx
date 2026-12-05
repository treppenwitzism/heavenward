import background from "../assets/scenes/cultivation.png";
import sprite from "../assets/sprites/player_meditating.png";

export function Scene() {
  return (
    <div className="backdrop" style={{ backgroundImage: `url(${background})` }}>
      <img className="scene-sprite" src={sprite} alt="Your cultivator, meditating" />
    </div>
  );
}