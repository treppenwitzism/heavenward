# Heavenward

A browser-based pixel-art idle cultivation RPG. Cultivate while you are away, then
explore, fight, join sects and walk your own path as a cultivator.

> Working title. 
> Status: in active development, and nearly everything here may change.

## Tech

- React + TypeScript + Vite
- Vitest for tests, ESLint for linting
- idb-keyval for saves (IndexedDB)
- Pixelify Sans via `@fontsource`

## Getting started

```
npm install
npm run dev      # start the dev server
npm test         # run the tests
npm run lint     # check the code
```

## Project layout

```
src/game/        Game logic. Pure TypeScript, no React.
src/game/definitions/   Game data: realms, items, sects, raids, arts
src/ui/          React screens and components
src/assets/      Pixel art
  icons/<group>/<id>.png   Icons, loaded by group and id
  ui/                      UI sheets (panels, buttons, bars)
  map/                     Map art
```

Rules of thumb:
- Game rules live in `src/game/` and are tested there. The UI only shows state and calls actions.
- The simulation is timestamp-based, so offline progress is computed when you return.
- Saves are versioned. Change the save shape, bump `SAVE_VERSION` and update `migrate()`.

## Art conventions

- Export everything at **1x**, nearest-neighbour, **no anti-aliasing**.
- Backgrounds are **640x360**. UI sheets use 9-slice where noted.
- Icons are looked up by group and id. A missing file shows nothing, and the icon test lists what is missing.
- Use only the project palette.

## Asset checklist: exploration
### Priority 1: needed for the first playable map

- [x] `src/assets/map/region_<id>.png`, 640x360, coloured terrain with **no buildings baked in**, clear spots of about 48x40 for 8-10 locations, important ones 40px or more from the edges
  - [x] `region_eastern_vale`
  - [x] `region_southern_wilds`
  - [x] `region_northern_peaks`
- [x] `src/assets/map/world.png`, 640x360, colourless parchment world map
- [x] `src/assets/ui/map_marker.png`, 72x96, 24x24 diamonds in 3 columns (normal, hover, selected) and 4 rows (peaceful, hostile, special, unknown)
  - [x] Peaceful row
  - [x] Hostile row
  - [x] Special row
  - [x] Unknown row
- [x] `src/assets/ui/map_label.png`, 24x12, name banner, two 12x12 9-slice tiles (normal, hover), slice 3
- [x] Marker glyphs in `src/assets/icons/map/`, 12x12, light on transparent:
  - [x] `sect`
  - [x] `village`
  - [x] `cave`
  - [x] `ruin`
  - [x] `camp`
  - [x] `trade`
  - [x] `abode`
  - [x] `boss`
  - [x] `realm`
  - [x] `unknown`
  - [x] `current` (player pin)

### Priority 2: location sprites (transparent)

- [ ] `src/assets/map/loc_sect_hall.png`, 48x40
- [ ] `src/assets/map/loc_sect_grand.png`, 48x40
- [ ] `src/assets/map/loc_village.png`, 48x32
- [ ] `src/assets/map/loc_cave.png`, 32x32
- [ ] `src/assets/map/loc_ruin.png`, 32x32
- [ ] `src/assets/map/loc_camp.png`, 48x32
- [ ] `src/assets/map/loc_abode.png`, 32x32 (default Abode, a small hut)

### Map travel (Phase B)

- [ ] `src/assets/map/char_marker.png`, 48x16: three 16x16 frames of character on the map (idle, walk 1, walk 2). Face right; the game flips it for left.
- [ ] `src/assets/map/dest_marker.png`, 24x12: two 12x12 frames of a small destination flag, so it can blink.

### Priority 3: later

- [ ] `src/assets/map/world_<id>.png`, 640x360 transparent region silhouettes in white (hover and select tint), one per region
- [ ] Fog or "uncharted" overlay for locked regions
- [ ] More Abode sprites (cave dwelling, sect quarters)
- [ ] A unique sprite per sect

### Other pending icons

- [ ] `src/assets/icons/items/mending_pill.png`
- [ ] `src/assets/icons/items/saint_resting_blade.png`
- [ ] `src/assets/icons/items/iron_monk_robe.png`

## Roadmap

Order matters: each phase builds on the one before.

**Phase A: Screen layout**
- [ ] Tabs move to a dock on the middle-right of the screen: icons only, expanding on hover to show titles
- [ ] Opening a tab shows its panel on the left, covering about 75% of the screen, with the dock still visible
- [ ] Cultivation becomes its own tab (using the Qi icon), so it can be closed to enjoy the scene
- [ ] Explore tab layout with the map

**Phase B: Travel on the map**
- [ ] A character marker on the region map
- [ ] Click a spot on the map and the character walks there over real time (speed tied to Qinggong)
- [ ] Location actions only appear when the character is at that location
- [ ] Abode: info, and rest to recover from injuries

**Phase C: Sects, rebuilt around the map**
- [ ] The Sects tab shows only your current sect and your status in it
- [ ] Joining and interacting with sects happens at their map location
- [ ] Spar ladder: outer disciple, then inner, core and Elder, each unlocked by beating the last (never the Sect Master)
- [ ] Trade at sects you haven't joined (outsider prices, limited stock)
- [ ] Joined sects: rank-ups also need victories over disciples of a set rank
- [ ] Tasks, shop and contribution stay in the Sects tab, reached from the map location

**Phase D: More places and actions**
- [ ] Village or trade stop: trade, inn rest, rumours, bounty board
- [ ] Cave, ruin or shrine: search, meditate, make an offering
- [ ] Bandit camp or boss lair: challenge, parley, bribe
- [ ] Physique (rolled at character creation) and the Comprehension stat it sets
- [ ] Inheritance realm: study the entrance once (rare material, time and a Comprehension check)

**Phase E: Consequences**
- [ ] Eliminate a sect, with an irreversible-choice confirmation screen
- [ ] Destroyed sects are gone for good, in the world and in the Sects tab

**After that**
- [ ] Region maps that reveal every location in a region, including bosses
- [ ] World map and travel between regions
- [ ] Enemy AI pass
- [ ] Faction standing and the morality system (Saint or Deviant paths)
- [ ] Martial competition invites
- [ ] Heavenly Rankings (accounts, rankings, backend)