import { BoxGeometry, BufferAttribute, Color, Euler, Matrix4, Quaternion, Shape, ShapeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CAR_COLORS } from './themes.js'
import { makeRng } from './textures.js'

/**
 * Three parking basements, simplified from the architect's basement plans and section AA.
 * Plan positions below are in drawing pixels (13.5 px = 1 m) with the lift core as origin,
 * so they can be compared with the sheets directly. Alignment with the tower is approximate.
 */
export const BASEMENTS = [
  { floor: -1, y: -3.5, above: 0.3, stacked: false },
  { floor: -2, y: -7.7, above: -3.5, stacked: true },
  { floor: -3, y: -11.9, above: -7.7, stacked: true },
]

const PX = 13.5
const X = (px) => (px - 420) / PX
const Z = (py) => (py - 655) / PX

const OUTLINE = [
  [78, 413], [322, 413], [322, 358], [540, 358], [610, 395], [610, 410], [640, 420], [668, 445], [668, 520],
  [728, 525], [728, 555], [745, 560], [745, 778], [728, 780], [728, 850], [675, 855], [670, 890], [640, 915],
  [545, 915], [545, 1003], [120, 1003], [120, 505], [78, 505],
]
const COLUMNS = [
  ...[410, 550, 785, 915].flatMap((py) => [[325, py], [437, py], [550, py]]),
  [605, 530], [605, 610], [605, 745], [605, 805], [690, 523], [690, 665], [690, 812],
]

// parking bays: [px, py, axis] where axis is the way the car points
const row = (axis, xs, ys) => xs.flatMap((px) => ys.map((py) => [px, py, axis]))
const COMMON = [
  ...row('z', [354, 385, 416, 461, 492, 523], [392]),
  ...row('z', [409, 440, 475, 507, 556, 588], [498]),
  ...row('x', [348], [492, 526]),
  ...row('x', [348, 408], [573]),
  ...row('x', [572], [573, 610, 645, 690, 722, 765]),
  ...row('x', [698], [548, 580, 612, 645, 690, 722, 757, 795, 830]),
  ...row('x', [348], [763, 808, 840]),
  ...row('z', [409, 440, 475, 508, 556, 588], [825]),
]
const SOUTH = row('z', [494, 524], [955])
// basement 3 has no tanks or STP, so that space holds more (un-stacked, tandem) bays
const B3_TANDEM = row('x', [170, 236], [575, 613, 652, 690, 778])
const B3_SOUTH = row('z', [376, 411, 447, 497, 533, 566], [955])

const shade = new Color()
const matrix = new Matrix4()
const quat = new Quaternion()
const unit = new BoxGeometry(1, 1, 1).toNonIndexed()
const LIGHT = new Vector3(0.35, 0.85, 0.4).normalize()
const normal = new Vector3()

/** Bakes simple directional shading into vertex colours, so it looks the same at any hour. */
function paint(g, color) {
  const n = g.attributes.normal
  const rgb = new Float32Array(n.count * 3)
  for (let i = 0; i < n.count; i++) {
    normal.fromBufferAttribute(n, i)
    shade.set(color).multiplyScalar(0.55 + 0.45 * Math.max(0, normal.dot(LIGHT))).toArray(rgb, i * 3)
  }
  g.setAttribute('color', new BufferAttribute(rgb, 3))
  g.deleteAttribute('uv')
  return g
}

function buildLevel({ floor, y, above, stacked }) {
  const parts = []
  const rng = makeRng(40 - floor)
  const box = (x, yy, z, sx, sy, sz, color, rx = 0) => {
    const g = unit.clone()
    g.applyMatrix4(matrix.compose(new Vector3(x, yy, z), quat.setFromEuler(new Euler(rx, 0, 0)), new Vector3(sx, sy, sz)))
    parts.push(paint(g, color))
  }
  /** Box given by its drawing-pixel rectangle. */
  const rect = (x0, y0, x1, y1, base, h, color) =>
    box(X((x0 + x1) / 2), y + base + h / 2, Z((y0 + y1) / 2), (x1 - x0) / PX, h, (y1 - y0) / PX, color)

  // slab
  const shape = new Shape()
  OUTLINE.forEach(([px, py], i) => shape[i ? 'lineTo' : 'moveTo'](X(px), -Z(py)))
  const slab = new ShapeGeometry(shape).toNonIndexed()
  slab.rotateX(-Math.PI / 2).translate(0, y, 0)
  parts.push(paint(slab, '#73777d'))

  // retaining wall, kept low so the parking stays visible
  OUTLINE.forEach(([px, py], i) => {
    const [qx, qy] = OUTLINE[(i + 1) % OUTLINE.length]
    const dx = X(qx) - X(px)
    const dz = Z(qy) - Z(py)
    const g = unit.clone()
    g.applyMatrix4(
      matrix.compose(
        new Vector3(X(px) + dx / 2, y + 0.6, Z(py) + dz / 2),
        quat.setFromEuler(new Euler(0, Math.atan2(-dz, dx), 0)),
        new Vector3(Math.hypot(dx, dz) + 0.3, 1.2, 0.3),
      ),
    )
    parts.push(paint(g, '#c9c5bd'))
  })

  // columns, lift and stair core
  for (const [px, py] of COLUMNS) rect(px - 6, py - 14, px + 6, py + 14, 0, 2.2, '#e4b93c')
  for (const py of [590, 632, 690, 722]) rect(470, py, 500, py + 34, 0, 2.4, '#d8d5cd') // lifts
  for (const py of [592, 700]) rect(338, py, 370, py + 40, 0, 2.4, '#d8d5cd')
  rect(400, 590, 455, 640, 0, 1.6, '#9aa0a8') // stairs
  rect(385, 680, 462, 742, 0, 1.6, '#9aa0a8')
  for (const py of [475, 520]) rect(208, py - 18, 238, py + 18, 0, 2.4, '#d8d5cd')

  // water tanks, pump room and sewage treatment plant
  if (floor !== -3) {
    rect(128, 455, 196, 560, 0, 1.8, '#5f7f94')
    rect(128, 575, 160, 668, 0, 1.8, '#4f8fb5')
    rect(178, 575, 248, 632, 0, 1.8, '#b5524a')
    rect(172, 640, 250, 668, 0, 1.8, '#b5524a')
    rect(326, 922, 462, 998, 0, 1.4, '#6f8f6a')
  }

  // ramp up to the level above: two legs and a turning landing (west side)
  const mid = (above - y) / 2
  const z0 = Z(700)
  const z1 = Z(940)
  const run = z1 - z0
  const tilt = Math.atan2(mid, run)
  const length = Math.hypot(run, mid)
  box(X(268), y + mid / 2, (z0 + z1) / 2, 5.6, 0.2, length, '#8d9197', -tilt) // rises towards the south
  box(X(167), y + mid * 1.5, (z0 + z1) / 2, 5.6, 0.2, length, '#8d9197', tilt) // continues back north
  box(X(217), y + mid, z1 + 2.2, 13.2, 0.2, 4.4, '#8d9197')

  // one-way driveway arrows
  const arrow = (px, py, dx, dz) => {
    rect(px - (dx ? 14 : 3), py - (dz ? 14 : 3), px + (dx ? 14 : 3), py + (dz ? 14 : 3), 0, 0.04, '#ff5a46')
    rect(px + dx * 14 - 7, py + dz * 14 - 7, px + dx * 14 + 7, py + dz * 14 + 7, 0, 0.04, '#ff5a46')
  }
  for (const px of [380, 500, 600]) {
    arrow(px, 448, 1, 0)
    arrow(px, 885, -1, 0)
  }
  for (const py of [520, 640, 760]) {
    arrow(286, py, 0, -1)
    arrow(648, py, 0, 1)
  }

  // bays, painted lines and cars
  let cars = 0
  const car = (px, py, axis, base) => {
    const color = CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)]
    const along = (l, w) => (axis === 'x' ? [l, w] : [w, l])
    const [bx, bz] = along(4.1, 1.75)
    const [cx, cz] = along(2.1, 1.6)
    box(X(px), y + base + 0.6, Z(py), bx, 0.62, bz, color)
    box(X(px), y + base + 1.15, Z(py), cx, 0.5, cz, '#202b38')
    box(X(px), y + base + 0.25, Z(py), bx * 0.72, 0.4, bz * 1.04, '#141414')
    cars++
  }
  const bay = ([px, py, axis], double) => {
    for (const s of [-1, 1]) {
      if (axis === 'x') rect(px - 30, py + s * 15.5 - 1, px + 30, py + s * 15.5 + 1, 0, 0.03, '#f2f2ee')
      else rect(px + s * 15.5 - 1, py - 30, px + s * 15.5 + 1, py + 30, 0, 0.03, '#f2f2ee')
    }
    car(px, py, axis, 0)
    if (!double) return
    // two-level stack parker: a platform on posts with a second car
    const [sx, sz] = axis === 'x' ? [60, 30] : [30, 60]
    rect(px - sx / 2, py - sz / 2, px + sx / 2, py + sz / 2, 1.65, 0.1, '#3d63a8')
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      rect(px + (a * sx) / 2 - 1, py + (b * sz) / 2 - 1, px + (a * sx) / 2 + 1, py + (b * sz) / 2 + 1, 0, 1.7, '#3d63a8')
    }
    car(px, py, axis, 1.75)
  }
  COMMON.forEach((b) => bay(b, stacked))
  if (floor === -3) {
    B3_SOUTH.forEach((b) => bay(b, false))
    B3_TANDEM.forEach((b) => bay(b, false))
  } else SOUTH.forEach((b) => bay(b, stacked))

  return { floor, y, cars, geometry: mergeGeometries(parts) }
}

export const buildBasements = () => BASEMENTS.map(buildLevel)
