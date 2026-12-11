import { useState } from "react";
import { AwakeningScreen } from "./ui/AwakeningScreen";
import { CharacterScreen } from "./ui/CharacterScreen";
import { CultivationScreen } from "./ui/CultivationScreen";
import { ExternalTechniquesScreen } from "./ui/ExternalTechniquesScreen";
import { InventoryScreen } from "./ui/InventoryScreen";
import { TechniquesScreen } from "./ui/TechniquesScreen";
import { useGame } from "./ui/useGame";
import { RaidsScreen } from "./ui/RaidsScreen";
import { ExplorationScreen } from "./ui/ExplorationScreen";
import { SectsScreen } from "./ui/SectsScreen";
import { Scene } from "./ui/Scene";
import { Icon } from "./ui/Icon";
import { BattleScreen } from "./ui/BattleScreen";
import { REGIONS, regionName } from "./game/definitions/sects";
import { visibleLocations } from "./game/map";
import { LocationPanel } from "./ui/LocationPanel";
import { RegionMap } from "./ui/RegionMap";

type Tab = "techniques" | "arts" | "inventory" | "character" | "raids" | "explore" | "sects";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "techniques", label: "Techniques", icon: "techniques" },
  { id: "arts", label: "Combat Arts", icon: "combat_arts" },
  { id: "explore", label: "Explore", icon: "explore" },
  { id: "raids", label: "Raids", icon: "raids" },
  { id: "sects", label: "Sects", icon: "sects" },
  { id: "inventory", label: "Inventory", icon: "inventory" },
  { id: "character", label: "Character", icon: "character" },
];


export default function App() {
  const game = useGame();
  const { state } = game;
  const [tab, setTab] = useState<Tab | null>(null);
  const [region, setRegion] = useState(REGIONS[0].id);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!state) return <p className="loading">Loading…</p>;
  if (!state.meta.awakened) return <AwakeningScreen state={state} onBegin={game.awaken} />;

  const battle = state.player.battle;
  const locations = visibleLocations(state, region);
  const selected = locations.find((l) => l.id === selectedId) ?? null;

  return (
    <div className={`app${tab === "explore" ? " map-open" : ""}`}>
      <Scene />

      {tab === "explore" && (
        <RegionMap
          locations={locations}
          regionId={region}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
          onRegion={(id) => {
            setRegion(id);
            setSelectedId(null);
          }}
        />
      )}

      <nav className="tabs">
        {TABS.map(({ id, label, icon }) => (
          <button
            key={id}
            aria-pressed={tab === id}
            onClick={() => setTab(tab === id ? null : id)}
          >
            <span className="label">
              <Icon group="tabs" id={icon} size={16} />
              {label}
            </span>
          </button>
        ))}
      </nav>

      <div className="stage">
        <div className="pane pane-left">
          <CultivationScreen
            state={state}
            offlineSummary={game.offlineSummary}
            onDismissSummary={game.dismissOfflineSummary}
            onBreakthrough={game.breakthroughNow}
            onReset={game.resetGame}
          />
        </div>

        {battle && (
          <BattleScreen
            key={`${battle.seed}-${battle.turn}`}
            battle={battle}
            state={state}
            onAct={game.act}
            onLeave={game.leaveBattle}
          />
        )}

        <div className="pane pane-right">
          {tab === "techniques" && (
            <TechniquesScreen
              state={state}
              onLearn={game.learnTechnique}
              onEquip={game.equip}
              onUpgrade={game.upgrade}
            />
          )}
          {tab === "arts" && (
            <ExternalTechniquesScreen
              state={state}
              onLearn={game.learnArt}
              onEquip={game.equipArt}
              onUnequip={game.unequipArt}
              onUpgrade={game.upgradeArt}
            />
          )}
          {tab === "inventory" && (
            <InventoryScreen
              state={state}
              onUse={game.consume}
              onEquip={game.equipGear}
              onDevGrant={game.grantKit}
            />
          )}
          {tab === "raids" && (
            <RaidsScreen
              state={state}
              report={game.report}
              onRaid={game.beginBattle}
              onDismissReport={game.dismissReport}
              onDevUnlock={game.devUnlockRaids}
            />
          )}
          {tab === "explore" && (
            <ExplorationScreen
              state={state}
              report={game.exploreReport}
              onExplore={game.exploreNow}
              onAnswer={game.answerStranger}
              onAnswerInvite={game.answerInvite}
              onDismiss={game.dismissExploreReport}
              onDevReset={game.devResetExploreCooldown}
              onDevLock={game.devLockRaids}
              onEnterRealm={game.enterRealm}
              onDevRealms={game.devFindRealms}
              regionName={regionName(region)}
              locationPanel={
                selected && (
                  <LocationPanel
                    state={state}
                    location={selected}
                    onBattle={game.beginBattle}
                    onOpenSects={() => setTab("sects")}
                    onClose={() => setSelectedId(null)}
                  />
                )
              }
            />
          )}
          {tab === "sects" && <SectsScreen state={state} game={game} />}
          {tab === "character" && <CharacterScreen state={state} onUnequip={game.unequipGear} />}
        </div>
      </div>

    </div >
  );
}