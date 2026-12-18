import { useEffect, useState } from "react";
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

type Tab =
  | "cultivation"
  | "techniques"
  | "arts"
  | "inventory"
  | "character"
  | "raids"
  | "explore"
  | "sects";

const TABS: { id: Tab; label: string; group: "tabs" | "stats"; icon: string }[] = [
  { id: "cultivation", label: "Cultivation", group: "stats", icon: "qi" },
  { id: "techniques", label: "Techniques", group: "tabs", icon: "techniques" },
  { id: "arts", label: "Combat Arts", group: "tabs", icon: "combat_arts" },
  { id: "explore", label: "Explore", group: "tabs", icon: "explore" },
  { id: "raids", label: "Raids", group: "tabs", icon: "raids" },
  { id: "sects", label: "Sects", group: "tabs", icon: "sects" },
  { id: "inventory", label: "Inventory", group: "tabs", icon: "inventory" },
  { id: "character", label: "Character", group: "tabs", icon: "character" },
];

export default function App() {
  const game = useGame();
  const { state } = game;
  const [tab, setTab] = useState<Tab | null>("cultivation");
  const [region, setRegion] = useState(REGIONS[0].id);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTab(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!state) return <p className="loading">Loading…</p>;
  if (!state.meta.awakened) return <AwakeningScreen state={state} onBegin={game.awaken} />;

  const battle = state.player.battle;
  const locations = visibleLocations(state, region);
  const selected = locations.find((l) => l.id === selectedId) ?? null;

  return (
    <div className="app">
      <Scene />

      {tab && (
        <div className={`pane panel-host${tab === "explore" ? " is-map" : ""}`}>
          {tab === "cultivation" && (
            <CultivationScreen
              state={state}
              offlineSummary={game.offlineSummary}
              onDismissSummary={game.dismissOfflineSummary}
              onBreakthrough={game.breakthroughNow}
              onReset={game.resetGame}
            />
          )}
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
              onRaid={game.beginBattle}
              onDevUnlock={game.devUnlockRaids}
            />
          )}
          {tab === "explore" && (
            <div className="explore-layout">
              <RegionMap
                locations={locations}
                regionId={region}
                selectedId={selected?.id ?? null}
                onSelect={setSelectedId}
                onRegion={(id) => {
                  setRegion(id);
                  setSelectedId(null);
                }}
                walker={state.player}
                onTravel={game.travelTo}
                onDevReveal={game.devRevealAll}
                onDevTeleport={game.devTeleport}
              />
              <div className="pane map-side">
                <ExplorationScreen
                  state={state}
                  report={game.exploreReport}
                  onExplore={game.exploreNow}
                  onAnswer={game.answerStranger}
                  onAnswerInvite={game.answerInvite}
                  onDismiss={game.dismissExploreReport}
                  onDevReset={game.devResetExploreCooldown}
                  onDevLock={game.devLockRaids}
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
                        onJoin={game.join}
                        onLeave={game.leave}
                        onTrade={game.trade}
                        onSetAbode={game.setSectAbode}
                        onClearAbode={game.clearSectAbode}
                        onVillageBuy={game.villageBuy}
                        onRumour={game.hearRumour}
                        onBoard={game.readBoard}
                        onRest={game.restAt}
                        onStopRest={game.endRestNow}
                        onVisit={game.visitSite}
                        onParley={game.parley}
                        onBribe={game.bribe}
                        onStudy={game.study}
                        onDevEliminate={game.devEliminate}
                      />
                    )
                  }
                />
              </div>
            </div>
          )}
          {tab === "sects" && <SectsScreen state={state} game={game} />}
          {tab === "character" && (
            <CharacterScreen
              state={state}
              onUnequip={game.unequipGear}
              onDevPhysique={game.devRerollPhysique}
            />
          )}
        </div>
      )}

      <nav className="dock" aria-label="Menu">
        {TABS.map(({ id, label, group, icon }) => (
          <button
            key={id}
            className="dock-tab"
            aria-label={label}
            aria-pressed={tab === id}
            onClick={() => setTab(tab === id ? null : id)}
          >
            <span className="dock-label">{label}</span>
            <Icon group={group} id={icon} size={16} />
          </button>
        ))}
      </nav>

      {battle && (
        <BattleScreen
          key={`${battle.seed}-${battle.turn}`}
          battle={battle}
          state={state}
          onAct={game.act}
          onLeave={game.leaveBattle}
        />
      )}
    </div>
  );
}