import { BoxGeometry, ExtrudeGeometry, Shape } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PLANS } from '../data/plans.js'
import { outlineOf } from '../data/tour.js'
import { mapper } from './plan.js'

/**
 * The top of the building, from the "12th (PT) Terrace Floor" sheets and sections A-A and C-C:
 * the terrace at +46.70 is open to the sky, and only the cafe and kitchen, the lift lobby and
 * passages, and the lift and stair core with its water tanks have a roof.
 */
const TERRACE = 46.7
const LOBBY_ROOF = 50.3
const CAFE_ROOF = 50.9
const TANK_ROOF = 52
const PARAPET_TOP = 52.5
const PERGOLA_WIDTH = 1.2 // the dashed line round the terrace on the sheet

const { X, Z } = mapper(PLANS[12].anchor)

const block = (x0, z0, x1, z1, y0, y1) =>
  new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
/** The same, with the footprint in sheet units. */
const onSheet = (px0, py0, px1, py1, y0, y1, grow = 0) =>
  block(X(px0) - grow, Z(py0) - grow, X(px1) + grow, Z(py1) + grow, y0, y1)

function terraceSlab() {
  const shape = new Shape()
  outlineOf(12).forEach(([x, z], i) => shape[i ? 'lineTo' : 'moveTo'](x, -z))
  return new ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false })
    .rotateX(-Math.PI / 2).translate(0, TERRACE - 0.2, 0)
}

/** Slats and an outer rail along the parapet top, on the three sides where the sheet shows them. */
function pergola() {
  const edge = outlineOf(12).slice(0, 12) // north, stepped east and south sides
  const outward = edge.slice(1).map(([x, z], i) => [Math.sign(z - edge[i][1]), -Math.sign(x - edge[i][0])])
  const outer = edge.map(([x, z], i) => {
    const sides = [outward[i - 1], outward[i]].filter(Boolean)
    return sides.reduce(([ax, az], [nx, nz]) => [ax + nx * PERGOLA_WIDTH, az + nz * PERGOLA_WIDTH], [x, z])
  })
  const between = ([ax, az], [bx, bz], half, y0, y1) =>
    block(Math.min(ax, bx) - half, Math.min(az, bz) - half, Math.max(ax, bx) + half, Math.max(az, bz) + half, y0, y1)
  return outward.flatMap(([nx, nz], i) => {
    const [ax, az] = edge[i]
    const [bx, bz] = edge[i + 1]
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.6)
    const slats = Array.from({ length: n + 1 }, (_, k) => {
      const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]
      return between([x, z], [x + nx * PERGOLA_WIDTH, z + nz * PERGOLA_WIDTH], 0.04, PARAPET_TOP - 0.2, PARAPET_TOP - 0.02)
    })
    return [between(outer[i], outer[i + 1], 0.07, PARAPET_TOP - 0.24, PARAPET_TOP), ...slats]
  })
}

/**
 * Meshes by build step: 12 is the terrace itself, 14 the walls below the roofs, 15 the roofs.
 * Steps above 12 lift away when the plan of the 12th floor is opened.
 */
export function buildRooftop() {
  const wall = (...r) => onSheet(...r, TERRACE, LOBBY_ROOF - 0.2)
  return [
    { floor: 12, kind: 'wall', geometry: terraceSlab() },
    { floor: 14, kind: 'glass', geometry: mergeGeometries([wall(342, 636, 568, 638), wall(342, 636, 344, 785)]) },
    { floor: 14, kind: 'wall', geometry: mergeGeometries([
      wall(342, 785, 346, 960), wall(342, 956, 580, 960), wall(564, 636, 568, 900), // cafe, kitchen and toilets
      wall(564, 900, 988, 904), wall(984, 960, 988, 1262), // passage (open to the terrace at its end) and lift lobby
      wall(789, 1299, 988, 1303), wall(789, 1262, 793, 1303),
      wall(582, 962, 895, 1262), // lift and stair core
    ]) },
    { floor: 15, kind: 'wall', geometry: mergeGeometries([
      onSheet(338, 631, 568, 962, LOBBY_ROOF - 0.05, CAFE_ROOF),
      onSheet(568, 900, 988, 962, LOBBY_ROOF - 0.2, LOBBY_ROOF + 0.02, 0.1),
      onSheet(895, 962, 988, 1303, LOBBY_ROOF - 0.2, LOBBY_ROOF + 0.02, 0.1),
      onSheet(789, 1262, 895, 1303, LOBBY_ROOF - 0.2, LOBBY_ROOF + 0.02, 0.1),
      onSheet(582, 962, 895, 1262, LOBBY_ROOF - 0.2, TANK_ROOF - 0.15),
      onSheet(582, 962, 895, 1262, TANK_ROOF - 0.15, TANK_ROOF, 0.12),
    ]) },
    { floor: 13, kind: 'fins', geometry: mergeGeometries(pergola()) },
  ]
}

/** Where the mast and aviation light stand. */
export const ROOF_TOP = [X(738), TANK_ROOF, Z(1112)]
