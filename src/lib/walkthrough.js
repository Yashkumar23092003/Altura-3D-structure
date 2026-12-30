import {
  BoxGeometry, BufferAttribute, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, Matrix4, PlaneGeometry, Path, Quaternion, Shape,
  SphereGeometry, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import columns from '../data/columns.json'
import { CORE, PLANS, SHEET_OF } from '../data/plans.js'
import { TOUR, outlineOf } from '../data/tour.js'
import { FLOORS } from './interior.js'
import { mapper } from './plan.js'
import { makeRng } from './textures.js'
import { GROUND_WELL, WELLS, buildStairs } from './walkCore.js'

/**
 * Eye-level interiors for the showcase. Rooms, walls and columns come from the drawings
 * (data/plans.js, data/columns.json); finishes, ceilings and furniture are assumed.
 */

const EYE = 1.6
const UP = new Vector3(0, 1, 0)
const SIDES = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }

const cube = new BoxGeometry(1, 1, 1)
const tube = new CylinderGeometry(1, 1, 1, 28)
const cone = new CylinderGeometry(0.45, 1, 1, 24, 1, true)
const ball = new SphereGeometry(1, 20, 14)
const pebble = new IcosahedronGeometry(1, 3)
const leafCard = new PlaneGeometry(1, 1)

const matrix = new Matrix4()
const quat = new Quaternion()

/** Projects UVs in metres so stone, timber and fabric keep a real-world scale. */
function metreUVs(g) {
  const { position: p, normal: n } = g.attributes
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const [ax, ay, az] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))]
    if (ay > ax && ay > az) uv.set([p.getX(i), p.getZ(i)], i * 2)
    else uv.set([ax > az ? p.getZ(i) : p.getX(i), p.getY(i)], i * 2)
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  return g
}

/** Collects shapes per finish. `at` moves the origin so furniture is drawn in its own space. */
class Kit {
  constructor() {
    this.parts = {}
    this.origin = new Vector3()
    this.yaw = 0
  }
  /** Draw at world (x, y, z) with local +z pointing along `dir`. */
  at(x, y, z, dir) {
    this.origin.set(x, y, z)
    this.yaw = Math.atan2(dir[0], dir[1])
    return this
  }
  add(finish, geometry, [x, y, z], [sx, sy, sz], keepUV = false) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    const pos = new Vector3(x, y, z).applyAxisAngle(UP, this.yaw).add(this.origin)
    g.applyMatrix4(matrix.compose(pos, quat.setFromAxisAngle(UP, this.yaw), new Vector3(sx, sy, sz)))
    ;(this.parts[finish] ??= []).push(keepUV ? g : metreUVs(g))
  }
  box(finish, pos, size) {
    this.add(finish, cube, pos, size)
  }
  soft(finish, pos, [w, h, d], r = 0.07) {
    this.add(finish, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), pos, [1, 1, 1])
  }
  disc(finish, pos, r, h) {
    this.add(finish, tube, pos, [r, h, r])
  }
  build() {
    return Object.entries(this.parts).map(([finish, parts]) => ({ finish, geometry: mergeGeometries(parts) }))
  }
}

/* ---------- furniture, drawn around the origin with the front facing +z ---------- */

function sofa(k, w = 2.4, fabric = 'fabric') {
  k.soft(fabric, [0, 0.27, 0], [w, 0.3, 0.95], 0.1)
  k.soft(fabric, [0, 0.58, -0.38], [w, 0.56, 0.26], 0.12)
  for (const s of [-1, 1]) k.soft(fabric, [s * (w / 2 - 0.12), 0.45, 0.02], [0.26, 0.42, 0.95], 0.12)
  const n = Math.round(w / 0.85)
  const seat = (w - 0.5) / n
  for (let i = 0; i < n; i++) k.soft(fabric, [-(w - 0.5) / 2 + seat * (i + 0.5), 0.47, 0.08], [seat - 0.03, 0.17, 0.72], 0.07)
  k.soft('accent', [-w / 2 + 0.5, 0.7, -0.16], [0.46, 0.4, 0.16], 0.08)
  k.soft('leather', [w / 2 - 0.52, 0.68, -0.14], [0.42, 0.36, 0.15], 0.07)
  k.box('dark', [0, 0.06, 0], [w - 0.2, 0.1, 0.75])
}

function armchair(k, fabric = 'accent') {
  k.soft(fabric, [0, 0.32, 0], [0.74, 0.24, 0.7], 0.1)
  k.soft(fabric, [0, 0.62, -0.3], [0.78, 0.56, 0.18], 0.09)
  for (const s of [-1, 1]) k.soft(fabric, [s * 0.36, 0.47, 0], [0.13, 0.36, 0.66], 0.06)
  for (const s of [-1, 1]) for (const t of [-1, 1]) k.disc('bronze', [s * 0.28, 0.1, t * 0.24], 0.018, 0.2)
}

function chair(k, fabric = 'fabric') {
  k.soft(fabric, [0, 0.46, 0], [0.48, 0.09, 0.48], 0.04)
  k.soft(fabric, [0, 0.76, -0.23], [0.46, 0.5, 0.07], 0.035)
  for (const s of [-1, 1]) for (const t of [-1, 1]) k.disc('bronze', [s * 0.19, 0.21, t * 0.19], 0.014, 0.42)
}

function officeChair(k) {
  k.soft('leather', [0, 0.5, 0], [0.52, 0.1, 0.52], 0.05)
  k.soft('leather', [0, 0.92, -0.25], [0.5, 0.72, 0.08], 0.04)
  k.disc('bronze', [0, 0.26, 0], 0.03, 0.4)
  k.disc('bronze', [0, 0.05, 0], 0.27, 0.03)
}

function coffeeTable(k, r = 0.55) {
  k.disc('stone', [0, 0.36, 0], r, 0.05)
  k.disc('bronze', [0, 0.18, 0], r * 0.45, 0.33)
  k.soft('accent', [r * 0.25, 0.41, 0.05], [0.3, 0.04, 0.22], 0.01)
  k.add('bronze', ball, [-r * 0.35, 0.45, -0.08], [0.07, 0.08, 0.07])
}

function executiveDesk(k) {
  k.soft('timber', [0, 0.75, 0], [2.1, 0.06, 0.9], 0.02)
  k.box('timber', [-0.95, 0.37, 0], [0.06, 0.72, 0.84])
  k.box('timber', [0.75, 0.37, 0], [0.45, 0.7, 0.8])
  k.box('bronze', [0, 0.5, 0.4], [1.8, 0.36, 0.02])
  k.box('dark', [0.05, 1.08, 0.05], [0.72, 0.42, 0.025])
  k.box('bronze', [0.05, 0.84, 0.08], [0.05, 0.16, 0.03])
  k.box('dark', [0.05, 0.785, -0.24], [0.44, 0.015, 0.14])
  k.disc('bronze', [-0.75, 0.9, 0.1], 0.02, 0.26)
  k.add('glow', cone, [-0.75, 1.1, 0.1], [0.14, 0.17, 0.14])
}

function plant(k, h = 1.9, seed = 3) {
  const rng = makeRng(seed)
  k.add('dark', cone, [0, 0.24, 0], [0.27, -0.48, 0.27])
  k.disc('soil', [0, 0.46, 0], 0.24, 0.02)
  k.disc('timber', [0, h * 0.42, 0], 0.025, h * 0.6)
  const keep = { origin: k.origin.clone(), yaw: k.yaw }
  for (let i = 0; i < 70; i++) {
    const a = rng() * 6.283
    const t = rng()
    const r = (0.15 + 0.4 * Math.sin(Math.PI * (0.15 + 0.8 * t))) * (0.5 + 0.5 * rng())
    const g = leafCard.clone().rotateX(-0.3 - rng() * 1.1).rotateY(a)
    k.add('leaf', g, [Math.sin(a) * r, h * 0.52 + t * h * 0.48, Math.cos(a) * r], [0.34, 0.34, 0.34], true)
  }
  k.origin.copy(keep.origin)
  k.yaw = keep.yaw
}

function floorLamp(k) {
  k.disc('bronze', [0, 0.02, 0], 0.16, 0.03)
  k.disc('bronze', [0, 0.8, 0], 0.014, 1.6)
  k.add('glow', cone, [0, 1.62, 0], [0.21, 0.28, 0.21])
}

/** Cluster of bronze and glowing pebbles hanging from `drop` metres of cable. */
function chandelier(k, ceiling, scale = 1) {
  const rng = makeRng(17)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + rng()
    const r = (i ? 0.25 + rng() * 0.6 : 0) * scale
    const y = ceiling - (0.55 + rng() * 0.55) * scale
    const s = (0.13 + rng() * 0.12) * scale
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 0.7]
    k.add(i % 3 === 1 ? 'glow' : 'bronze', pebble, [x, y, z], [s * 1.2, s * 0.85, s])
    k.disc('dark', [x, (y + ceiling) / 2, z], 0.006, ceiling - y)
  }
}

function pendant(k, ceiling, y = 2.05) {
  k.add('glow', ball, [0, y, 0], [0.13, 0.13, 0.13])
  k.disc('bronze', [0, y + 0.13, 0], 0.05, 0.06)
  k.disc('dark', [0, (y + ceiling) / 2, 0], 0.006, ceiling - y)
}

function boardTable(k, length, ceiling) {
  k.soft('timber', [0, 0.74, 0], [1.15, 0.07, length], 0.03)
  for (const s of [-1, 1]) k.box('bronze', [0, 0.36, s * (length / 2 - 0.55)], [0.6, 0.7, 0.1])
  for (let z = -length / 2 + 0.45; z <= length / 2 - 0.4; z += 0.8) pendantRow(k, z, ceiling)
}
function pendantRow(k, z, ceiling) {
  k.disc('dark', [0, (2 + ceiling) / 2, z], 0.005, ceiling - 2)
  k.box('bronze', [0, 2, z], [0.07, 0.06, 0.82])
  k.box('glow', [0, 1.962, z], [0.045, 0.012, 0.8])
}

function roundTable(k, r, cloth) {
  k.disc(cloth ? 'linen' : 'stone', [0, 0.74, 0], r, 0.04)
  if (cloth) k.add('linen', new CylinderGeometry(r, r * 1.04, 0.62, 32, 1, true), [0, 0.42, 0], [1, 1, 1])
  else k.disc('bronze', [0, 0.36, 0], 0.07, 0.72)
  k.disc('bronze', [0, 0.84, 0], 0.045, 0.16)
  k.add('glow', ball, [0, 0.95, 0], [0.05, 0.07, 0.05])
}

function shelves(k, w) {
  k.box('timber', [0, 1.1, -0.16], [w, 2.2, 0.03])
  for (let i = 0; i < 5; i++) {
    k.box('timber', [0, 0.1 + i * 0.52, 0], [w, 0.035, 0.34])
    if (i < 4) k.box('glow', [0, 0.1 + (i + 1) * 0.52 - 0.03, -0.1], [w - 0.1, 0.012, 0.02])
  }
  const rng = makeRng(29)
  for (let i = 0; i < 4; i++) for (let x = -w / 2 + 0.2; x < w / 2 - 0.1; x += 0.2 + rng() * 0.3) {
    const h = 0.12 + rng() * 0.24
    k.soft(['accent', 'linen', 'bronze', 'leather'][Math.floor(rng() * 4)], [x, 0.12 + i * 0.52 + h / 2, 0], [0.07 + rng() * 0.12, h, 0.18], 0.015)
  }
  for (const s of [-1, 1]) k.box('bronze', [s * w / 2, 1.1, 0], [0.03, 2.2, 0.36])
}

function displayTable(k) {
  k.soft('stone', [0, 0.86, 0], [1.5, 0.06, 0.75], 0.02)
  k.box('timber', [0, 0.42, 0], [1.3, 0.82, 0.6])
  for (const x of [-0.5, -0.1, 0.35]) k.soft('accent', [x, 0.97, 0.05], [0.28, 0.16, 0.24], 0.04)
  k.soft('leather', [0.62, 1.0, -0.1], [0.2, 0.22, 0.14], 0.03)
}

/* ---------- room layouts, in room space: u runs towards the windows, v towards the far end ---------- */

function frameOf(floor, stop) {
  const plan = PLANS[floor]
  const { X, Z } = mapper(plan.anchor)
  const [, , px0, py0, px1, py1] = plan.rooms.filter((r) => r[0] === stop.room)[stop.nth ?? 0]
  const [x0, z0, x1, z1] = [X(px0), Z(py0), X(px1), Z(py1)]
  // the restaurant and banquet slab sits 0.3 m up, as in interior.js
  const raised = floor === 2 && stop.set !== 'auditorium' && !stop.open ? 0.3 : 0
  const y = FLOORS[floor].y0 + 0.05 + raised
  const U = SIDES[stop.win]
  const V = SIDES[stop.to]
  const [w, d] = [x1 - x0, z1 - z0]
  const D = U[0] ? w : d
  const L = V[0] ? w : d
  const c = [(x0 + x1) / 2, (z0 + z1) / 2]
  const point = (u, v) => [c[0] + U[0] * u + V[0] * v, c[1] + U[1] * u + V[1] * v]
  return { x0, z0, x1, z1, y, U, V, D, L, point, height: FLOORS[floor].top - y }
}

/** `put(u, v, facing, clearance, draw)` skips anything that would stand in a column or wall. */
function dress(k, stop, f, put) {
  const { D, L, U, V, height: H } = f
  const back = [-U[0], -U[1]]
  const towards = [-V[0], -V[1]] // facing the visitor
  const ceiling = H - 0.3
  const none = 0

  if (stop.set === 'office') {
    const wide = D > 5
    put(wide ? -0.3 : 0.1, L * 0.02, U, none, () => k.soft('carpet', [0, 0.012, 0], [3.4, 0.022, Math.min(D - 0.8, 3.6)], 0.01))
    put(-D / 2 + 0.95, L * 0.02, U, 0.5, () => sofa(k, 2.5))
    put(-D / 2 + 2.15, L * 0.02, U, 0.4, () => coffeeTable(k))
    if (wide) for (const s of [-1, 1]) put(0.35, L * 0.02 + s * 0.75, back, 0.35, () => armchair(k))
    put(-D / 2 + 1.9, L * 0.02, U, none, () => chandelier(k, ceiling, wide ? 1 : 0.7))
    const table = wide ? 0.3 : -0.1
    put(table, L * 0.29, V, 0.5, () => boardTable(k, Math.min(2.6, L * 0.27), ceiling))
    for (const s of [-1, 1]) for (const dv of [-0.75, 0, 0.75]) put(table + s * 0.92, L * 0.29 + dv, s > 0 ? back : U, 0.22, () => officeChair(k))
    if (wide) put(D / 2 - 0.9, -L * 0.14, back, 0.5, () => { executiveDesk(k) })
    if (wide) put(D / 2 - 0.15, -L * 0.14, back, none, () => officeChair(k))
    put(D / 2 - 0.45, L / 2 - 0.5, U, 0.25, () => plant(k, 2.1, 5))
    put(D / 2 - 0.45, -L * 0.3, U, 0.25, () => plant(k, 1.8, 9))
    put(-D / 2 + 0.5, -L * 0.17, U, 0.15, () => floorLamp(k))
  } else if (stop.set === 'lounge') {
    put(0, L * 0.05, U, none, () => k.soft('carpet', [0, 0.012, 0], [5, 0.022, 4.6], 0.01))
    put(-1.9, L * 0.05, U, 0.5, () => sofa(k, 3))
    put(1.9, L * 0.05, back, 0.5, () => sofa(k, 3))
    put(0, L * 0.05, U, 0.5, () => coffeeTable(k, 0.8))
    for (const s of [-1, 1]) put(s * 0.7, L * 0.05 + 2, towards, 0.35, () => armchair(k, 'leather'))
    put(0, L * 0.05, U, none, () => chandelier(k, ceiling, 1.7))
    put(0, L / 2 - 1.1, towards, 0.5, () => {
      k.soft('timber', [0, 0.55, 0], [3.4, 1.1, 0.6], 0.03)
      k.soft('stone', [0, 1.12, 0.03], [3.6, 0.05, 0.75], 0.02)
      k.box('glow', [0, 0.08, 0.32], [3.2, 0.03, 0.02])
    })
    for (const s of [-1, 1]) put(s * (D / 2 - 0.6), L / 2 - 0.7, towards, 0.25, () => plant(k, 2.4, 11 + s))
    put(D / 2 - 0.6, -L * 0.22, towards, 0.25, () => plant(k, 2, 21))
  } else if (stop.set === 'lobby') {
    for (const s of [-1, 1]) {
      put(s * (D / 2 - 0.45), L / 2 - 0.7, towards, 0.2, () => plant(k, 2.1, 31 + s))
    }
    put(0, L / 2 - 0.55, towards, 0.3, () => {
      k.soft('stone', [0, 0.82, 0], [1.5, 0.05, 0.4], 0.02)
      for (const s of [-1, 1]) k.box('bronze', [s * 0.6, 0.4, 0], [0.05, 0.8, 0.36])
      k.add('bronze', pebble, [0.3, 1.0, 0], [0.13, 0.18, 0.13])
    })
    put(0, 0, V, none, () => k.soft('carpet', [0, 0.012, 0], [1.5, 0.022, L * 0.72], 0.01))
    for (const v of [-0.25, 0, 0.25]) put(0, L * v, V, none, () => pendant(k, ceiling, 2.35))
  } else if (stop.set === 'shop') {
    for (const v of [-0.12, 0.2]) for (const u of [-0.2, 0.2]) put(D * u, L * v, V, 0.45, () => displayTable(k))
    for (let u = -D / 2 + 1; u < D / 2 - 0.8; u += 1.9) if (Math.abs(u) > 1.6) put(u, L / 2 - 0.35, towards, 0.2, () => shelves(k, 1.7))
    for (const v of [-0.12, 0.2]) for (const u of [-0.2, 0.2]) put(D * u, L * v, V, none, () => pendant(k, ceiling, 2.1))
    put(D / 2 - 0.6, -L * 0.25, towards, 0.25, () => plant(k, 1.9, 41))
  } else if (stop.set === 'banquet' || stop.set === 'dining') {
    const big = stop.set === 'banquet'
    const [step, r, seats] = big ? [3.1, 0.85, 8] : [2.3, 0.48, 4]
    const cloth = big
    for (let v = -L / 2 + (big ? 4.8 : 2.6); v < L / 2 - 1.2; v += step) for (let u = -D / 2 + step * 0.5; u < D / 2 - step * 0.35; u += step) {
      put(u, v, V, r + 0.3, () => roundTable(k, r, cloth))
      for (let i = 0; i < seats; i++) {
        const a = (i / seats) * 6.283 + 0.39
        const d = [Math.sin(a), Math.cos(a)]
        put(u + d[0] * (r + 0.36), v + d[1] * (r + 0.36), [-(U[0] * d[0] + V[0] * d[1]), -(U[1] * d[0] + V[1] * d[1])], 0.2, () => chair(k, big ? 'linen' : 'accent'))
      }
      if (big ? Math.abs(u) < 1.6 : true) put(u, v, V, none, () => (big ? chandelier(k, ceiling, 1.5) : pendant(k, ceiling)))
    }
    for (const s of [-1, 1]) put(s * (D / 2 - 0.5), L / 2 - 0.5, towards, 0.25, () => plant(k, 2.2, 51 + s))
  } else if (stop.set === 'auditorium') {
    put(0, L / 2 - 1.9, towards, none, () => {
      k.box('timber', [0, 0.3, 0], [D - 0.6, 0.6, 3.4])
      k.box('glow', [0, 0.57, 1.72], [D - 0.8, 0.02, 0.02])
      k.box('screen', [0, 2.35, -1.5], [D * 0.62, 2.6, 0.06])
      k.box('dark', [0, 2.35, -1.55], [D * 0.62 + 0.2, 2.8, 0.06])
      k.soft('timber', [-D * 0.3, 1.15, 0.6], [0.6, 1.1, 0.45], 0.03)
    })
    for (let v = L / 2 - 6; v > -L / 2 + 3; v -= 1.1) for (let u = -D / 2 + 0.7; u < D / 2 - 0.5; u += 0.62) {
      if (Math.abs(u) < 0.75) continue // aisle
      put(u, v, V, 0.2, () => {
        k.soft('velvet', [0, 0.42, 0], [0.52, 0.14, 0.5], 0.05)
        k.soft('velvet', [0, 0.78, -0.25], [0.52, 0.66, 0.12], 0.05)
        k.box('dark', [0, 0.18, -0.05], [0.4, 0.36, 0.3])
      })
    }
    for (let v = -L / 2 + 2; v < L / 2 - 4; v += 3) for (const s of [-1, 1]) put(s * (D / 2 - 0.08), v, s > 0 ? back : U, none, () => k.box('glow', [0, 2.1, 0.02], [0.08, 0.7, 0.05]))
  } else if (stop.set === 'terrace') {
    const small = L < 5
    put(small ? -0.4 : 0.4, small ? 0.5 : L * 0.05, small ? U : towards, 0.4, () => sofa(k, small ? 1.7 : 2.6, 'linen'))
    if (!small) {
      put(0.4, L * 0.05 - 1.5, U, 0.4, () => coffeeTable(k, 0.6))
      for (const s of [-1, 1]) put(0.4 + s * 1.7, L * 0.05 - 1.4, s > 0 ? back : U, 0.35, () => armchair(k, 'leather'))
      for (let v = -L / 2 + 3.6; v < L / 2; v += 3) put(D / 2 - 0.5, v, U, 0.3, () => planter(k, Math.round(v * 7) + 90))
    } else put(D / 2 - 0.5, 1.2, U, 0.2, () => plant(k, 1.6, 71))
  } else if (stop.set === 'refuge') {
    // kept clear, as a refuge area must be; two benches only
    for (const s of [-1, 1]) put(-D / 2 + 0.7, s * 3, U, 0.4, () => k.soft('timber', [0, 0.42, 0], [1.8, 0.08, 0.45], 0.02))
    for (const s of [-1, 1]) for (const e of [-1, 1]) put(-D / 2 + 0.7, s * 3 + e * 0.7, U, none, () => k.box('dark', [0, 0.2, 0], [0.06, 0.4, 0.4]))
  }
}

function planter(k, seed) {
  k.soft('stone', [0, 0.28, 0], [1.9, 0.56, 0.55], 0.03)
  const rng = makeRng(Math.abs(seed) + 1)
  for (let i = 0; i < 90; i++) {
    const g = leafCard.clone().rotateX(-0.2 - rng() * 1.2).rotateY(rng() * 6.283)
    k.add('leaf', g, [(rng() - 0.5) * 1.8, 0.6 + rng() * 0.55, (rng() - 0.5) * 0.5], [0.36, 0.36, 0.36], true)
  }
  k.box('glow', [0, 0.02, 0.29], [1.7, 0.02, 0.02])
}

/* ---------- shell ---------- */

/** Shortest distance from a point to the facade line. */
function facadeDistance(x, z, outline) {
  return Math.min(...outline.map(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    const [dx, dz] = [bx - ax, bz - az]
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    return Math.hypot(x - ax - dx * t, z - az - dz * t)
  }))
}

/** Ray-cast point-in-polygon test. */
function within(polygon, x, z) {
  let hit = false
  polygon.forEach(([ax, az], i) => {
    const [bx, bz] = polygon[(i + 1) % polygon.length]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit
  })
  return hit
}

function wallBox(k, finish, x0, z0, x1, z1, y, h, t) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  k.at((x0 + x1) / 2, y, (z0 + z1) / 2, [z1 - z0, -(x1 - x0)])
  k.box(finish, [0, h / 2, 0], [len + t, h, t])
}

/** A framed 2.4 m doorway with its leaf (two when wide) standing open, and wall above. */
function door(k, [ax, az], [bx, bz], into, y, rise) {
  const width = Math.hypot(bx - ax, bz - az)
  const h = 2.4 // as drawn on Section A-A
  const dir = ax === bx ? [into, 0] : [0, into]
  k.at((ax + bx) / 2, y, (az + bz) / 2, dir)
  const hinge = Math.sign((bx - ax) * dir[1] - (bz - az) * dir[0])
  k.box('plaster', [0, (h + rise) / 2, 0], [width, rise - h, 0.16])
  k.box('bronze', [0, h - 0.03, 0], [width, 0.06, 0.2])
  for (const s of [-1, 1]) k.box('bronze', [s * (width / 2 - 0.025), h / 2, 0], [0.05, h, 0.2])
  const double = width > 1.5
  const leaf = (double ? width / 2 : width) - 0.08
  for (const s of double ? [-1, 1] : [hinge]) {
    k.box('timber', [s * (width / 2 - 0.075), h / 2 - 0.02, 0.1 + leaf / 2], [0.045, h - 0.1, leaf])
    k.box('bronze', [s * (width / 2 - 0.13), 1.05, leaf], [0.03, 0.3, 0.03])
  }
}

/**
 * Stainless doors, frame, floor indicator and call button on the door side of a lift.
 * The core's concrete can stand proud of the car, so the doors sit on whatever is outermost.
 */
function liftFront(k, [x0, z0, x1, z1], side, y, rise, concrete, open) {
  const [nx, nz] = SIDES[side]
  const along = nx ? [z0, z1] : [x0, x1]
  const mid = (along[0] + along[1]) / 2
  const width = Math.min(1, along[1] - along[0] - 0.3) // openings are 1.0 m on the plan
  const sign = nx + nz
  let face = nx ? (sign > 0 ? x1 : x0) : sign > 0 ? z1 : z0
  for (const [cx0, cz0, cx1, cz1] of concrete) {
    const [a, b, lo, hi] = nx ? [cz0, cz1, cx0, cx1] : [cx0, cx1, cz0, cz1]
    if (b < mid - width / 2 || a > mid + width / 2) continue
    if (lo > face + 0.4 || hi < face - 0.4) continue
    face = sign > 0 ? Math.max(face, hi + 0.02) : Math.min(face, lo - 0.02)
  }
  const h = Math.min(2.3, rise - 0.6)
  k.at(nx ? face : mid, y, nx ? mid : face, [nx, nz])
  // the door wall: a jamb either side and the wall above
  const span = along[1] - along[0]
  const jamb = (span - width) / 2
  for (const s of [-1, 1]) k.box('plaster', [(s * (width + jamb + 0.14)) / 2, (rise - 0.05) / 2, -0.07], [jamb + 0.14, rise - 0.05, 0.14])
  k.box('plaster', [0, (h + rise - 0.05) / 2, -0.07], [width, rise - 0.05 - h, 0.14])
  if (open) {
    const depth = (nx ? x1 - x0 : z1 - z0) - 0.35 + Math.abs(face - (nx ? (sign > 0 ? x1 : x0) : sign > 0 ? z1 : z0))
    const car = span - 0.4
    k.box('stone', [0, 0.02, -depth / 2], [car, 0.04, depth])
    k.box('steel', [0, h / 2, -depth], [car, h, 0.04])
    for (const s of [-1, 1]) {
      k.box('steel', [(s * car) / 2, h / 2, -depth / 2 - 0.08], [0.04, h, depth - 0.16])
      k.box('bronze', [s * (car / 2 - 0.07), 0.95, -depth / 2], [0.04, 0.05, depth - 0.3])
    }
    k.box('bronze', [0, 0.95, -depth + 0.07], [car - 0.3, 0.05, 0.04])
    k.box('plaster', [0, h + 0.03, -depth / 2], [car, 0.04, depth])
    k.box('glow', [0, h, -depth / 2], [car * 0.5, 0.015, depth * 0.5])
  } else k.box('dark', [0, h / 2, 0.02], [width, h, 0.02])
  for (const s of [-1, 1]) {
    // parked in the jambs when the lift is open
    k.box('steel', [s * width * (open ? 0.72 : 0.25), h / 2, open ? -0.155 : 0.04], [width / 2 - 0.012, h - 0.02, 0.02])
    k.box('bronze', [s * (width / 2 + 0.06), h / 2 + 0.05, 0.05], [0.12, h + 0.1, 0.07])
  }
  k.box('bronze', [0, h + 0.07, 0.05], [width + 0.24, 0.14, 0.07])
  k.box('dark', [0, h + 0.27, 0.04], [0.42, 0.16, 0.03])
  k.box('glow', [0, h + 0.27, 0.06], [0.16, 0.06, 0.01])
  k.box('bronze', [width / 2 + 0.26, 1.1, 0.04], [0.09, 0.22, 0.03])
  k.box('glow', [width / 2 + 0.26, 1.12, 0.06], [0.03, 0.03, 0.01])
}

function slab(k, finish, outline, y, thickness, holes = []) {
  const shape = new Shape()
  outline.forEach(([x, z], i) => shape[i ? 'lineTo' : 'moveTo'](x, -z))
  for (const [x0, z0, x1, z1] of holes) {
    shape.holes.push(new Path().moveTo(x0, -z0).lineTo(x1, -z0).lineTo(x1, -z1).lineTo(x0, -z1))
  }
  const g = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  g.rotateX(-Math.PI / 2)
  k.at(0, y, 0, [0, 1]).add(finish, g, [0, 0, 0], [1, 1, 1])
}

function overlaps(rects, x, z, r) {
  return rects.some(([x0, z0, x1, z1]) => x + r > x0 && x - r < x1 && z + r > z0 && z - r < z1)
}

/** True when nothing solid stands on the spot or in the first few metres of the view. */
function clearView(solid, [x, z], [fx, fz]) {
  const d = Math.hypot(fx - x, fz - z)
  for (let s = 0; s <= Math.min(4.5, d); s += 0.3) {
    if (overlaps(solid, x + ((fx - x) * s) / d, z + ((fz - z) * s) / d, 0.25 + s * 0.12)) return false
  }
  return true
}

function buildWalk(floor) {
  const plan = PLANS[floor]
  const { X, Z } = mapper(plan.anchor)
  const { y0, top } = FLOORS[floor]
  const outline = outlineOf(floor)
  const roofed = floor !== 12
  const rise = top - y0
  const k = new Kit()
  const solid = [] // footprints furniture must avoid
  const furniture = [] // [x, z, radius], walked around but not through
  const decks = [] // open terraces outside the glass line

  slab(k, 'stone', outline, y0 + 0.005, 0.03, floor ? WELLS : [...WELLS, GROUND_WELL])
  if (roofed) slab(k, 'plaster', outline, top - 0.04, 0.03, WELLS)

  for (const [px0, py0, px1, py1] of plan.walls) {
    const [x0, z0, x1, z1] = [X(px0), Z(py0), X(px1), Z(py1)]
    // the glass is already there; short walls that only touch the facade stay
    if ([0, 0.5, 1].every((t) => facadeDistance(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, outline) < 0.75)) continue
    const parapet = floor === 2 && (py1 < 744 || py0 < 744 || (px0 >= 1097 && px1 >= 1097 && px0 !== px1 && py0 !== py1))
    const shopfront = floor === 1 && ((px0 !== px1 && py0 !== py1) || px0 === 1190)
    if (parapet) {
      wallBox(k, 'pane', x0, z0, x1, z1, y0, 1.1, 0.03)
      k.box('bronze', [0, 1.12, 0], [Math.hypot(x1 - x0, z1 - z0), 0.05, 0.07])
      continue
    }
    wallBox(k, shopfront ? 'pane' : 'plaster', x0, z0, x1, z1, y0, rise, shopfront ? 0.04 : 0.16)
    if (!shopfront) k.box('bronze', [0, 0.06, 0], [Math.hypot(x1 - x0, z1 - z0) + 0.16, 0.1, 0.18])
    if (px0 === px1 || py0 === py1) solid.push([Math.min(x0, x1) - 0.1, Math.min(z0, z1) - 0.1, Math.max(x0, x1) + 0.1, Math.max(z0, z1) + 0.1])
  }

  for (const [ax, ay, bx, by, into] of plan.doors ?? []) door(k, [X(ax), Z(ay)], [X(bx), Z(by)], into, y0, rise)

  const concrete = []
  for (const [px0, py0, px1, py1] of columns[SHEET_OF[floor]]) {
    const [x0, z0, x1, z1] = [X(px0), Z(py0), X(px1), Z(py1)]
    if (x0 < -19.5) continue // ramp structure outside the facade
    k.at((x0 + x1) / 2, y0, (z0 + z1) / 2, [0, 1])
    // columns are timber clad; the long core walls are plastered, or they read as blank wooden slabs
    const finish = Math.max(x1 - x0, z1 - z0) > 1.5 ? 'plaster' : 'timber'
    k.box(finish, [0, rise / 2, 0], [x1 - x0 + 0.04, rise, z1 - z0 + 0.04])
    solid.push([x0, z0, x1, z1])
    concrete.push([x0, z0, x1, z1])
  }

  buildStairs(k, { floor, y: y0, up: roofed ? FLOORS[floor + 1].y0 - y0 : 0, down: floor ? y0 - FLOORS[floor - 1].y0 : 0, height: rise, solid })

  const core = mapper(CORE.anchor)
  const lifts = [
    ...CORE.lifts.map(([name, ...r]) => [core, r, name === 'Lift 2']),
    ...(plan.lifts ?? []).map(([, a, b, c, d]) => [{ X, Z }, [a, b, c, d, 'e']]),
  ]
  for (const [m, [px0, py0, px1, py1, side], open] of lifts) {
    const car = [m.X(px0), m.Z(py0), m.X(px1), m.Z(py1)]
    const [x0, z0, x1, z1] = car
    // the shaft itself, so there is a wall behind the doors where the drawings show no concrete
    if (!open) k.at((x0 + x1) / 2, y0, (z0 + z1) / 2, [0, 1]).box('plaster', [0, rise / 2, 0], [x1 - x0 - 0.3, rise - 0.08, z1 - z0 - 0.04])
    solid.push(car)
    liftFront(k, car, side, y0, rise, concrete, open)
  }

  const stops = TOUR[floor].stops.map((stop) => {
    const f = frameOf(floor, stop)
    const { x0, z0, x1, z1, y, U, V, D, L, point, height } = f
    const [cx, cz] = point(0, 0)
    if (stop.open) decks.push([x0, z0, x1, z1])
    const covered = !stop.open && (roofed || stop.set === 'dining')

    if (y > y0 + 0.1 || stop.open) {
      k.at(cx, 0, cz, [0, 1]).box(stop.open ? 'timber' : 'stone', [0, (y0 + y) / 2, 0], [x1 - x0, y - y0 + 0.01, z1 - z0])
    }
    if (covered) {
      if (!roofed) k.at(cx, y, cz, [0, 1]).box('plaster', [0, height + 0.05, 0], [x1 - x0 + 0.4, 0.1, z1 - z0 + 0.4])
      // dropped ceiling with a lit cove around it
      const [w, d] = [x1 - x0, z1 - z0]
      k.at(cx, y, cz, [0, 1])
      k.box('plaster', [0, height - 0.24, 0], [w - 1.1, 0.08, d - 1.1])
      k.box('cove', [0, height - 0.17, 0], [w - 1.25, 0.05, d - 1.25])
      for (let a = -w / 2 + 1.2; a <= w / 2 - 1.1; a += 1.6) for (let b = -d / 2 + 1.2; b <= d / 2 - 1.1; b += 1.6) k.disc('glow', [a, height - 0.283, b], 0.05, 0.01)
    }
    if (stop.feature) {
      // timber end wall with a backlit stone panel
      const [fx, fz] = point(0, L / 2 + 0.02)
      k.at(fx, y, fz, [-V[0], -V[1]])
      k.box('timber', [0, height / 2, 0], [D, height, 0.06])
      const pw = Math.min(D * 0.55, 6)
      k.box('onyx', [0, height * 0.52, 0.04], [pw, height * 0.72, 0.04])
      for (const s of [-1, 1]) k.box('bronze', [(s * pw) / 2, height * 0.52, 0.06], [0.04, height * 0.72, 0.08])
      for (const s of [-1, 1]) k.box('bronze', [0, height * (0.52 + s * 0.36), 0.06], [pw, 0.04, 0.08])
    }

    const put = (u, v, dir, clearance, draw) => {
      const [x, z] = point(u, v)
      if (clearance && overlaps(solid, x, z, clearance)) return
      if (clearance) furniture.push([x, z, clearance])
      k.at(x, y, z, dir)
      draw()
    }
    dress(k, stop, f, put)

    // stand at the near end, a little to the inner side, looking down the room and out
    const inner = stop.set === 'banquet' ? -D * 0.12 : -D / 2 + Math.min(1, D * 0.24)
    const straight = stop.set === 'auditorium' || stop.set === 'lobby'
    const far = straight ? point(0, L / 2) : point(D * 0.22, L * 0.42)
    const spots = [0, 0.15, 0.3, 0.45, 0.6].flatMap((du) => [0.6, 1.2, 2].map((dv) => point((straight ? 0 : inner) + du * D, -L / 2 + dv)))
    const near = spots.find((p) => clearView(solid, p, far)) ?? spots[0]
    const outside = [cx + U[0] * (D / 2 + 16), cz + U[1] * (D / 2 + 16)]
    const lamp = (v) => { const [x, z] = point(0, L * v); return [x, y + (covered ? height * 0.6 : 2.4), z] }
    return {
      ...stop,
      eye: [near[0], y + EYE, near[1]],
      look: [far[0], y + EYE - 0.12, far[1]],
      approach: { eye: [outside[0], y + 3, outside[1]], look: [cx, y + 1.4, cz] },
      lamps: [lamp(-0.25), lamp(0.05), lamp(0.33)],
      size: Math.max(D, L),
    }
  })

  /** One step from (x, z), sliding along walls and round furniture instead of stopping dead. */
  const blocked = (x, z) => {
    const onDeck = decks.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)
    if (!onDeck && !within(outline, x, z)) return true
    return facadeDistance(x, z, outline) < 0.3 || overlaps(solid, x, z, 0.28)
  }
  const bumps = (x, z) => furniture.some(([fx, fz, r]) => Math.hypot(x - fx, z - fz) < r + 0.15)
  const step = (x, z, dx, dz) => {
    const parts = Math.ceil(Math.hypot(dx, dz) / 0.12) // short strides, so thin walls are not skipped
    for (let i = 0; i < parts; i++) {
      const [sx, sz] = [dx / parts, dz / parts]
      const stuck = bumps(x, z)
      const go = [[sx, sz], [sx, 0], [0, sz]].find(([mx, mz]) => (mx || mz) && !blocked(x + mx, z + mz) && (stuck || !bumps(x + mx, z + mz)))
      if (!go) break
      x += go[0]
      z += go[1]
    }
    return [x, z]
  }

  return { meshes: k.build(), stops, step }
}

let cache = { floor: null }
/** Geometry grouped by finish, plus camera stops, for one floor. Only the last floor is kept. */
export function getWalk(floor) {
  if (cache.floor !== floor) {
    cache.meshes?.forEach((m) => m.geometry.dispose())
    cache = { floor, ...buildWalk(floor) }
  }
  return cache
}
