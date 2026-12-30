# Altura 3D massing (illustrative)

3D view of the tower and its surroundings, built with React + react-three-fiber. It has two parts:

- **Showcase** (opens first): evening flight down to the tower, select a floor, press Enter and walk through its rooms.
  - Tower: drag to turn, scroll or pinch to zoom, right-drag to move, click a floor to select it, double-click to go in.
  - Rooms: drag to look, scroll or the up/down arrow keys to walk, left/right arrow keys to turn, A/D to sidestep.
- **Explore the plans** (button, top right): the plan viewer with floors, basements, time of day and colours.

Illustrative only, not the approved design. Room layouts, lifts, stairs, columns and parking follow the drawings in `assets/`; facade, furniture, neighbour heights, trees and vehicles are assumed.

When the drawings change: run `python3 scripts/extract-columns.py` (columns and shear walls), then update the rooms and walls in `src/data/plans.js` and `src/data/parking.js` by hand.

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # static site in dist/

## Showcase
- `src/data/tour.js` floor names, which rooms can be visited, and which way the visitor looks
- `src/lib/walkthrough.js` full-height rooms built from the drawings, plus assumed ceilings and furniture
- `src/lib/walkMaterials.js` interior finishes, all assumed
- `src/components/` ShowcaseUi (page), ShowcaseRig (camera), FloorPick (floor highlight), Walkthrough, Skyline
- `SHOWCASE_LOOK` in `src/store.js` sets its hour and facade colour
- `src/photos/` photo-real pictures and video; drop files in by name and they replace the live 3D (see the README there)
- If the facade outline changes in tower.glb, update the outlines in `tour.js` too

## Layout
- `public/models/` tower.glb (Meshy) and context.glb (OSM buildings/roads)
- `src/components/` one file per scene element (Tower, City, Trees, Cars, SkyDome, Lighting, Effects, Ui ...)
- `src/lib/` pure helpers: materials, textures, UV projection, time-of-day, traffic, themes
- `src/store.js` UI state (zustand)

Bodoni Moda typeface in `public/fonts/`, SIL Open Font License.

Map data © OpenStreetMap contributors, available under the Open Database License.
