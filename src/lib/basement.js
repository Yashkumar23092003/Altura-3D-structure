import { Vector3 } from 'three'
import columns from '../data/columns.json'
import { BASEMENT_PLANS } from '../data/parking.js'
import { CORE, SCALE } from '../data/plans.js'
import { CAR_COLORS } from './themes.js'
import { makeRng } from './textures.js'
import { Builder, buildCore, coreLabels, lift, mapper } from './plan.js'

/** Three parking basements, from the basement sheets and section A-A. */
export const BASEMENTS = [
  { floor: -1, key: 'b1', y: -3.5, above: 0.3 },
  { floor: -2, key: 'b2', y: -7.7, above: -3.5 },
  { floor: -3, key: 'b3', y: -11.9, above: -7.7 },
]

const TINT = { service: '#9aa0a8', water: '#4f8fb5', fire: '#b5524a', stp: '#6f8f6a' }
const HEIGHT = { service: 0.1, water: 1.6, fire: 1.6, stp: 1.2 }
const LIGHT = new Vector3(0.35, 0.85, 0.4).normalize()
const normal = new Vector3()

/** Bakes simple directional shading into vertex colours, so it looks the same at any hour. */
function bake(g) {
  const n = g.attributes.normal
  const rgb = g.attributes.color
  for (let i = 0; i < n.count; i++) {
    normal.fromBufferAttribute(n, i)
    const k = 0.55 + 0.45 * Math.max(0, normal.dot(LIGHT))
    rgb.setXYZ(i, rgb.getX(i) * k, rgb.getY(i) * k, rgb.getZ(i) * k)
  }
  return g
}

/** Ray-cast point-in-polygon test. */
function inside([x, y], polygon) {
  let hit = false
  polygon.forEach(([ax, ay], i) => {
    const [bx, by] = polygon[(i + 1) % polygon.length]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
  })
  return hit
}

function buildLevel({ floor, key, y, above }) {
  const plan = BASEMENT_PLANS[key]
  const { X, Z, scale } = mapper(plan.anchor, plan.scale)
  const rng = makeRng(40 - floor)
  const b = new Builder()
  const labels = coreLabels(y)

  const outline = plan.outline.map(([px, py]) => [X(px), Z(py)])
  b.flat(outline, y, '#73777d')
  // retaining wall, kept low so the parking stays visible
  outline.forEach(([px, pz], i) => b.wall(px, pz, ...outline[(i + 1) % outline.length], y, 1.2, 0.3, '#c9c5bd'))

  for (const [name, type, px0, py0, px1, py1] of plan.rooms) {
    b.block(X(px0), Z(py0), X(px1), Z(py1), y, HEIGHT[type], TINT[type])
    labels.push([name, [X((px0 + px1) / 2), y + 2.2, Z((py0 + py1) / 2)]])
  }

  for (const [px0, py0, px1, py1] of columns[key]) {
    if (!inside([(px0 + px1) / 2, (py0 + py1) / 2], plan.outline)) continue
    b.block(X(px0), Z(py0), X(px1), Z(py1), y, 2.2, '#3a3d44')
    b.block(X(px0) - 0.04, Z(py0) - 0.04, X(px1) + 0.04, Z(py1) + 0.04, y + 2.2, 0.06, '#f2c230')
  }

  buildCore(b, y, above - y)
  for (const [name, px0, py0, px1, py1] of plan.lifts) {
    lift(b, X(px0), Z(py0), X(px1), Z(py1), y, 2.4)
    labels.push([name, [X((px0 + px1) / 2), y + 2.6, Z((py0 + py1) / 2)]])
  }

  // two-way ramp on the west side, placed from the core so it stacks on every level
  const core = mapper(CORE.anchor)
  const [x0, x1] = [core.X(182), core.X(332)]
  const [z0, z1] = [core.Z(1150), core.Z(1600)]
  const rise = above - y
  b.box(
    [(x0 + x1) / 2, y + rise / 2, (z0 + z1) / 2],
    [x1 - x0, 0.2, Math.hypot(z1 - z0, rise)],
    '#8d9197', 0, -Math.atan2(rise, z1 - z0),
  )
  labels.push(['Ramp', [(x0 + x1) / 2, y + rise / 2 + 1, (z0 + z1) / 2]])

  let cars = 0
  const k = scale / SCALE // bay sizes below are in units of the full-size sheets
  const car = (px, py, axis, base) => {
    const color = CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)]
    const along = (l, w) => (axis === 'x' ? [l, w] : [w, l])
    const [bx, bz] = along(4.0, 1.75)
    const [cx, cz] = along(2.1, 1.6)
    b.box([X(px), y + base + 0.6, Z(py)], [bx, 0.62, bz], color)
    b.box([X(px), y + base + 1.15, Z(py)], [cx, 0.5, cz], '#202b38')
    b.box([X(px), y + base + 0.25, Z(py)], [bx * 0.72, 0.4, bz * 1.04], '#141414')
    cars++
  }
  const bay = ([px, py, axis], stacked) => {
    const half = 29 * k
    const long = 57 * k
    for (const s of [-1, 1]) {
      const [ax, ay, bx, by] = axis === 'x' ? [px - long, py + s * half, px + long, py + s * half] : [px + s * half, py - long, px + s * half, py + long]
      b.wall(X(ax), Z(ay), X(bx), Z(by), y + 0.01, 0.03, 0.08, '#f2f2ee')
    }
    car(px, py, axis, 0)
    if (!stacked) return
    // two-level stack parker: a platform on posts with a second car
    const [sx, sz] = axis === 'x' ? [110 * k, 54 * k] : [54 * k, 110 * k]
    b.block(X(px - sx / 2), Z(py - sz / 2), X(px + sx / 2), Z(py + sz / 2), y + 1.65, 0.1, '#3d63a8')
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      b.box([X(px + (i * sx) / 2), y + 0.85, Z(py + (j * sz) / 2)], [0.1, 1.7, 0.1], '#3d63a8')
    }
    car(px, py, axis, 1.75)
  }
  plan.bays.forEach((p) => bay(p, plan.stacked))
  plan.tandem.forEach((p) => bay(p, false))

  return { floor, y, cars, labels, geometry: bake(b.build()) }
}

let cache
export const buildBasements = () => (cache ??= BASEMENTS.map(buildLevel))
