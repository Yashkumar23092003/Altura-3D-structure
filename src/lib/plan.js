import { BoxGeometry, BufferAttribute, Color, Euler, Matrix4, Quaternion, Shape, ShapeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CORE, ORIGIN, SCALE } from '../data/plans.js'

const unitBox = new BoxGeometry(1, 1, 1).toNonIndexed()
const matrix = new Matrix4()
const quat = new Quaternion()

/** Sheet position -> model metres. */
export function mapper(anchor, scale = SCALE) {
  const X = (px) => ORIGIN[0] + (px - anchor[0]) / scale
  const Z = (py) => ORIGIN[1] + (py - anchor[1]) / scale
  return { X, Z, scale }
}

/** Collects coloured primitives, then merges them into a single geometry. */
export class Builder {
  constructor() {
    this.parts = []
  }
  add(src, [x, y, z], [sx, sy, sz], color, rotY = 0, rotX = 0) {
    const g = src.clone()
    g.applyMatrix4(matrix.compose(new Vector3(x, y, z), quat.setFromEuler(new Euler(rotX, rotY, 0)), new Vector3(sx, sy, sz)))
    this.paint(g, color)
  }
  paint(g, color) {
    const c = new Color(color)
    const rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
    g.setAttribute('color', new BufferAttribute(rgb, 3))
    this.parts.push(g)
  }
  box(pos, size, color, rotY, rotX) {
    this.add(unitBox, pos, size, color, rotY, rotX)
  }
  /** Box standing on `y`, given by its footprint in model metres. */
  block(x0, z0, x1, z1, y, height, color) {
    this.box([(x0 + x1) / 2, y + height / 2, (z0 + z1) / 2], [x1 - x0, height, z1 - z0], color)
  }
  /** Wall between two model points. */
  wall(x0, z0, x1, z1, y, height, thick, color) {
    const dx = x1 - x0
    const dz = z1 - z0
    this.box([x0 + dx / 2, y + height / 2, z0 + dz / 2], [Math.hypot(dx, dz) + thick, height, thick], color, Math.atan2(-dz, dx))
  }
  /** Flat polygon (model x, z pairs) at height y. */
  flat(points, y, color) {
    const shape = new Shape()
    points.forEach(([x, z], i) => shape[i ? 'lineTo' : 'moveTo'](x, -z))
    const g = new ShapeGeometry(shape).toNonIndexed()
    g.rotateX(-Math.PI / 2).translate(0, y, 0)
    this.paint(g, color)
  }
  build() {
    this.parts.forEach((g) => g.deleteAttribute('uv'))
    return mergeGeometries(this.parts)
  }
}

const STEP = '#d9d6cf'

/** A straight flight from (x0,z0)-(x1,z1), climbing from ya to yb along +dir. */
function flight(b, x0, z0, x1, z1, ya, yb, axis, dir) {
  const n = 12
  const len = axis === 'x' ? x1 - x0 : z1 - z0
  for (let i = 0; i < n; i++) {
    const from = (dir > 0 ? i : n - 1 - i) * (len / n)
    const top = ya + ((i + 1) / n) * (yb - ya)
    const shade = i % 2 ? STEP : '#b9b5ad'
    if (axis === 'x') b.block(x0 + from, z0, x0 + from + len / n, z1, top - 0.18, 0.18, shade)
    else b.block(x0, z0 + from, x1, z0 + from + len / n, top - 0.18, 0.18, shade)
  }
}

/** Single flight along the longer side of its footprint (shop and store stairs). */
export function straightStair(b, x0, z0, x1, z1, y, rise) {
  flight(b, x0, z0, x1, z1, y, y + rise, x1 - x0 > z1 - z0 ? 'x' : 'z', -1)
}

/** Lift shaft: walls on three sides, the car and its door on the fourth. */
export function lift(b, x0, z0, x1, z1, y, height, door = 'e') {
  const t = 0.08
  const sides = { n: [x0, z0, x1, z0], s: [x0, z1, x1, z1], w: [x0, z0, x0, z1], e: [x1, z0, x1, z1] }
  for (const [side, p] of Object.entries(sides)) {
    if (side !== door) b.wall(...p, y, height, t, '#5d636c')
  }
  b.block(x0 + 0.2, z0 + 0.2, x1 - 0.2, z1 - 0.2, y + 0.06, 0.16, '#c9ced6') // car floor
  const [ax, az, bx, bz] = sides[door]
  const mx = (ax + bx) / 2
  const mz = (az + bz) / 2
  // two sliding door leaves
  for (const s of [-1, 1]) {
    if (ax === bx) b.box([mx, y + 1.05, mz + s * 0.3], [0.08, 2.1, 0.56], '#dfe3e8')
    else b.box([mx + s * 0.3, y + 1.05, mz], [0.56, 2.1, 0.08], '#dfe3e8')
  }
}

/** The lift core: six lifts, two dog-leg staircases, shaft and service ducts. */
export function buildCore(b, y, rise) {
  const { X, Z } = mapper(CORE.anchor)
  const height = Math.min(rise, 2.4)
  for (const [, x0, y0, x1, y1, door] of CORE.lifts) lift(b, X(x0), Z(y0), X(x1), Z(y1), y, height, door)
  for (const [px0, py0, px1, py1] of CORE.stairs) {
    const [x0, z0, x1, z1] = [X(px0), Z(py0), X(px1), Z(py1)]
    const landing = 1.2
    const mid = (z0 + z1) / 2
    flight(b, x0 + landing, mid + 0.08, x1 - landing, z1, y, y + rise / 2, 'x', -1)
    b.block(x0, z0, x0 + landing, z1, y + rise / 2 - 0.15, 0.15, STEP)
    flight(b, x0 + landing, z0, x1 - landing, mid - 0.08, y + rise / 2, y + rise, 'x', 1)
    b.block(x1 - landing, z0, x1, z1, y + 0.02, 0.06, STEP)
  }
  const [a, c, d, e] = CORE.shaft
  b.block(X(a), Z(c), X(d), Z(e), y + 0.02, 0.08, '#2b2f36')
  for (const [x0, y0, x1, y1] of CORE.ducts) b.block(X(x0), Z(y0), X(x1), Z(y1), y, 1.2, '#6d737c')
}

/** Tags for the core, so they show wherever the core does. */
export function coreLabels(y) {
  const { X, Z } = mapper(CORE.anchor)
  const at = (x0, y0, x1, y1) => [X((x0 + x1) / 2), y + 2.6, Z((y0 + y1) / 2)]
  return [
    ...CORE.lifts.map(([name, ...r]) => [name, at(...r)]),
    ...CORE.stairs.map((r, i) => [`Stair ${i + 1}`, at(...r)]),
  ]
}
