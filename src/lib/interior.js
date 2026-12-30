import { IcosahedronGeometry } from 'three'
import columns from '../data/columns.json'
import { PLANS, SHEET_OF } from '../data/plans.js'
import { Builder, buildCore, coreLabels, lift, mapper, straightStair } from './plan.js'

/**
 * Floor levels from section A-A (and matching tower.glb). `y0` is the top of the floor slab and
 * `top` the underside of the slab above. `x`/`z` are the extents used to frame the camera.
 */
const TYPICAL = { x: [-18.4, 18.9], z: [-18.6, 18.9] }
export const FLOORS = [
  { floor: 0, y0: 0.3, top: 4.4, x: [-18.9, 18.9], z: [-28.8, 25] },
  { floor: 1, y0: 4.7, top: 7.5, x: [-18.6, 18.9], z: [-29, 18.9] },
  { floor: 2, y0: 7.7, top: 12.3, x: [-18.6, 18.9], z: [-32.6, 18.9] },
  ...[12.5, 16.3, 20.0, 23.8, 27.5, 31.3, 35.0, 38.8, 42.5].map((y0, i) => ({
    floor: i + 3, y0, top: i === 8 ? 46.5 : y0 + 3.5, ...TYPICAL,
  })),
  { floor: 12, y0: 46.7, top: 50.3, ...TYPICAL },
]

const unitBlob = new IcosahedronGeometry(1, 0)

const TINT = {
  office: '#e9dfc9', shop: '#e8cfa6', lobby: '#d9d6e8', wet: '#8fc4d8', service: '#a9adb4', kitchen: '#f0b9a0',
  terrace: '#a9c48a', refuge: '#f2d27a', banquet: '#d7b6d9', restaurant: '#e7b98c', auditorium: '#8c86a8',
}
const WOOD = '#a9794b'
const CHAIR = '#3f5f8a'
const WALL_H = 1.35 // partitions are cut low so rooms can be read from above

function desk(b, x, y, z) {
  b.box([x, y + 0.74, z], [1.3, 0.06, 0.65], WOOD)
  b.box([x, y + 0.37, z], [1.2, 0.72, 0.06], '#b9bcc2')
  b.box([x, y + 0.98, z - 0.18], [0.45, 0.3, 0.04], '#1b1d22')
  b.box([x, y + 0.45, z + 0.62], [0.45, 0.08, 0.45], CHAIR)
  b.box([x, y + 0.75, z + 0.84], [0.45, 0.5, 0.07], CHAIR)
}

function table(b, x, y, z) {
  b.box([x, y + 0.72, z], [1, 0.06, 1], '#f1ede4')
  b.box([x, y + 0.36, z], [0.12, 0.72, 0.12], '#3a3d42')
  for (const [dx, dz] of [[-0.75, 0], [0.75, 0], [0, -0.75], [0, 0.75]]) b.box([x + dx, y + 0.45, z + dz], [0.4, 0.08, 0.4], '#8a3f3f')
}

/** Positions spaced about `step` apart, centred within [a, b]. */
function spread(a, b, step, margin) {
  const n = Math.max(0, Math.floor((b - a - 2 * margin) / step) + 1)
  const start = (a + b) / 2 - ((n - 1) * step) / 2
  return Array.from({ length: n }, (_, i) => start + i * step)
}

function furnish(b, type, x0, z0, x1, z1, y) {
  const cx = (x0 + x1) / 2
  if (type === 'office') {
    for (const x of spread(x0, x1, 1.7, 0.9)) for (const z of spread(z0, z1, 2.1, 1.1)) desk(b, x, y, z)
  } else if (type === 'shop') {
    // display shelving in rows
    for (const x of spread(x0, x1, 1.9, 0.8)) b.block(x - 0.25, z0 + 0.8, x + 0.25, z1 - 0.8, y, 1.0, '#b08b62')
  } else if (type === 'banquet' || type === 'restaurant') {
    for (const x of spread(x0, x1, 2.4, 1.1)) for (const z of spread(z0, z1, 2.4, 1.1)) table(b, x, y, z)
  } else if (type === 'auditorium') {
    const stage = x0 + 3
    b.block(x0 + 0.4, z0 + 0.6, stage, z1 - 0.6, y, 0.5, WOOD)
    for (let x = stage + 2.4; x < x1 - 0.6; x += 1.1) {
      for (let z = z0 + 0.8; z < z1 - 0.6; z += 0.65) {
        if (Math.abs(z - (z0 + z1) / 2) < 0.7) continue // aisle
        b.block(x - 0.22, z - 0.26, x + 0.22, z + 0.26, y + 0.2, 0.25, '#a2343c')
        b.block(x + 0.18, z - 0.26, x + 0.3, z + 0.26, y + 0.2, 0.75, '#a2343c')
      }
    }
  } else if (type === 'kitchen') {
    b.block(x0, z0, x1, z0 + 0.6, y, 0.9, '#c4c9cf')
    b.block(x0, z0, x0 + 0.6, z1, y, 0.9, '#c4c9cf')
  } else if (type === 'wet') {
    b.block(cx - 0.25, z0 + 0.15, cx + 0.25, z0 + 0.75, y, 0.45, '#ffffff')
  }
}

function buildFloor(def) {
  const { floor, y0, top } = def
  const plan = PLANS[floor]
  const rise = top - y0
  const { X, Z } = mapper(plan.anchor)
  const b = new Builder()
  const lights = new Builder()
  const labels = coreLabels(y0)

  for (const points of plan.tints ?? []) b.flat(points.map(([x, y]) => [X(x), Z(y)]), y0 + 0.03, TINT.terrace)

  for (const [name, type, px0, py0, px1, py1] of plan.rooms) {
    const [x0, z0, x1, z1] = [X(px0), Z(py0), X(px1), Z(py1)]
    // the restaurant and banquet slab sits 0.6 m above the auditorium
    const y = floor === 2 && type !== 'auditorium' && type !== 'terrace' ? y0 + 0.3 : y0
    b.block(x0, z0, x1, z1, y0, y - y0 + 0.05, TINT[type])
    furnish(b, type, x0, z0, x1, z1, y + 0.05)
    if (name) labels.push([name, [(x0 + x1) / 2, y + 1.4, (z0 + z1) / 2]])
    if (type !== 'terrace') {
      for (const x of spread(x0, x1, 4, 0.6)) for (const z of spread(z0, z1, 4, 0.6)) {
        lights.box([x, top - 0.06, z], [1.1, 0.04, 0.5], '#ffffff')
      }
    }
  }

  // dark sheets marking where there is no floor, for the plan view only; the skylight on the 3rd is real
  const voids = new Builder()
  for (const [x0, y, x1, y1] of plan.voids ?? []) {
    ;(floor === 3 ? b : voids).block(X(x0), Z(y), X(x1), Z(y1), y0, 0.04, '#2b2f36')
  }

  for (const [x0, y, x1, y1] of plan.walls) b.wall(X(x0), Z(y), X(x1), Z(y1), y0, WALL_H, 0.18, '#6f6a63')

  // columns and shear walls, as solid on the drawing: dark with a yellow cap
  const height = Math.min(rise, 2.4)
  for (const [px0, py0, px1, py1] of columns[SHEET_OF[floor]]) {
    const [x0, z0, x1, z1] = [X(px0), Z(py0), X(px1), Z(py1)]
    if (x0 < -19.5) continue // ramp structure outside the facade
    b.block(x0, z0, x1, z1, y0, height, '#3a3d44')
    b.block(x0 - 0.04, z0 - 0.04, x1 + 0.04, z1 + 0.04, y0 + height, 0.06, '#f2c230')
  }

  buildCore(b, y0, rise)
  for (const [name, px0, py0, px1, py1] of plan.lifts ?? []) {
    lift(b, X(px0), Z(py0), X(px1), Z(py1), y0, height)
    labels.push([name, [X((px0 + px1) / 2), y0 + 2.6, Z((py0 + py1) / 2)]])
  }
  for (const [px0, py0, px1, py1] of plan.stairs ?? []) straightStair(b, X(px0), Z(py0), X(px1), Z(py1), y0, rise)

  if (plan.reception) {
    const [px0, py0, px1, py1] = plan.reception
    b.block(X(px0), Z(py0), X(px1), Z(py1), y0, 1.1, WOOD)
    labels.push(['Reception', [X(px0), y0 + 2, Z((py0 + py1) / 2)]])
  }

  // a few planters on the open terraces
  for (const [, type, px0, py0, px1, py1] of plan.rooms) {
    if (type !== 'terrace') continue
    for (const x of spread(X(px0), X(px1), 3.5, 0.5)) {
      const z = Z(py0) + 0.5
      b.box([x, y0 + 0.25, z], [0.5, 0.5, 0.5], '#7a5a40')
      b.add(unitBlob, [x, y0 + 0.85, z], [0.42, 0.45, 0.42], '#4f8f45')
    }
  }

  return { floor, furniture: b.build(), lights: lights.build(), voids: voids.parts.length ? voids.build() : null, labels }
}

/** Geometry (vertex coloured), ceiling light panels and room tags for one floor. */
const cache = new Map()
export function buildFloorInterior(def) {
  if (!cache.has(def.floor)) cache.set(def.floor, buildFloor(def))
  return cache.get(def.floor)
}
