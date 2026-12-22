# Altura 3D massing (illustrative)

Exterior-only 3D view of the tower and its surroundings, built with React + react-three-fiber.
Illustrative only, not the approved design: facade, neighbour heights, interior layouts and furniture, trees and vehicles are assumed (no real floor plans were used).

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # static site in dist/

## Layout
- `public/models/` tower.glb (Meshy) and context.glb (OSM buildings/roads)
- `src/components/` one file per scene element (Tower, City, Trees, Cars, SkyDome, Lighting, Effects, Ui ...)
- `src/lib/` pure helpers: materials, textures, UV projection, time-of-day, traffic, themes
- `src/store.js` UI state (zustand)

Map data © OpenStreetMap contributors, available under the Open Database License.
