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

- [ ] `src/assets/map/region_<id>.png`, 640x360, coloured terrain with **no buildings baked in**, clear spots of about 48x40 for 8-10 locations, important ones 40px or more from the edges
  - [ ] `region_eastern_vale`
  - [ ] `region_southern_wilds`
  - [ ] `region_northern_peaks`
- [ ] `src/assets/map/world.png`, 640x360, colourless parchment world map
- [ ] `src/assets/ui/map_marker.png`, 72x96, 24x24 diamonds in 3 columns (normal, hover, selected) and 4 rows (peaceful, hostile, special, unknown)
  - [ ] Peaceful row
  - [ ] Hostile row
  - [ ] Special row
  - [ ] Unknown row
- [ ] `src/assets/ui/map_label.png`, 24x12, name banner, two 12x12 9-slice tiles (normal, hover), slice 3
- [ ] Marker glyphs in `src/assets/icons/map/`, 12x12, light on transparent:
  - [ ] `sect`
  - [ ] `village`
  - [ ] `cave`
  - [ ] `ruin`
  - [ ] `camp`
  - [ ] `trade`
  - [ ] `abode`
  - [ ] `boss`
  - [ ] `realm`
  - [ ] `unknown`
  - [ ] `current` (player pin, may be 16x16)

### Priority 2: location sprites (transparent)

- [ ] `src/assets/map/loc_sect_hall.png`, 48x40
- [ ] `src/assets/map/loc_sect_grand.png`, 48x40
- [ ] `src/assets/map/loc_village.png`, 48x32
- [ ] `src/assets/map/loc_cave.png`, 32x32
- [ ] `src/assets/map/loc_ruin.png`, 32x32
- [ ] `src/assets/map/loc_camp.png`, 48x32
- [ ] `src/assets/map/loc_abode.png`, 32x32 (default Abode, a small hut)

### Priority 3: later

- [ ] `src/assets/map/world_<id>.png`, 640x360 transparent region silhouettes in white (hover and select tint), one per region
- [ ] Fog or "uncharted" overlay for locked regions
- [ ] More Abode sprites (cave dwelling, sect quarters)
- [ ] A unique sprite per sect

### Other pending icons

- [ ] `src/assets/icons/items/mending_pill.png`
- [ ] `src/assets/icons/items/saint_resting_blade.png`
- [ ] `src/assets/icons/items/iron_monk_robe.png`
- [ ] Screen border `src/assets/ui/frame.png` (96x96 sheet of 32x32 tiles), then enable its CSS

## Roadmap (rough)

- World and region maps, locations, and Abodes
- Enemy AI pass
- Art upgrades and more content
- Heavenly Rankings (accounts, rankings, backend)