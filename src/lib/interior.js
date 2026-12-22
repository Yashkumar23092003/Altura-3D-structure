import { BoxGeometry, BufferAttribute, Color, Euler, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeRng } from './textures.js'

/**
 * Floor levels measured from tower.glb. `y0` is the top of the floor slab and
 * `top` the underside of the slab above. `x`/`z` are the usable bounds inside the glass.
 * The layouts generated from them are ASSUMED (no real plans were used).
 */
const TYPICAL = { x: [-18.3, 18.3], z: [-18.3, 18.3] }
export const FLOORS = [
  { floor: 0, y0: 0.3, top: 4.4, x: [-18.4, 18.4], z: [-28.6, 24.6], kind: 'lobby' },
  { floor: 1, y0: 4.7, top: 7.5, x: [-18.4, 18.8], z: [-28.8, 18.6], kind: 'office' },
  { floor: 2, y0: 7.7, top: 12.3, x: [-18.4, 18.9], z: [-18.6, 18.9], kind: 'office' },
  { floor: 3, y0: 12.5, top: 16.0, ...TYPICAL, kind: 'office' },
  { floor: 4, y0: 16.3, top: 19.8, ...TYPICAL, kind: 'office' },
  { floor: 5, y0: 20.0, top: 23.5, ...TYPICAL, kind: 'office' },
  { floor: 6, y0: 23.8, top: 27.3, ...TYPICAL, kind: 'office' },
  { floor: 7, y0: 27.5, top: 31.0, ...TYPICAL, kind: 'office' },
  { floor: 8, y0: 31.3, top: 34.8, ...TYPICAL, kind: 'office' },
  { floor: 9, y0: 35.0, top: 38.5, ...TYPICAL, kind: 'office' },
  { floor: 10, y0: 38.8, top: 42.3, ...TYPICAL, kind: 'office' },
  { floor: 11, y0: 42.5, top: 46.5, ...TYPICAL, kind: 'office' },
]

// every floor gets its own accent colour, so floors are easy to tell apart
const ACCENTS = ['#e0a458', '#20a4a8', '#ff7a59', '#f5b13d', '#8b6fd0', '#5fb878', '#3f7fd6', '#e9578c', '#a8cf45', '#f08a2c', '#3ec6e0', '#d8504d']
const FLOOR_FINISH = ['#e8e2d6', '#c9a577', '#8f949c', '#d8cdb8']
const LEAVES = ['#3f7a3a', '#4f8f45', '#2f6b36']

const unitBox = new BoxGeometry(1, 1, 1).toNonIndexed()
const unitBlob = new IcosahedronGeometry(1, 0)
const matrix = new Matrix4()
const quat = new Quaternion()

/** Collects coloured primitives, then merges them into a single geometry. */
class Builder {
  constructor() {
    this.parts = []
  }
  add(src, [x, y, z], [sx, sy, sz], color, rotY = 0) {
    const g = src.clone()
    g.applyMatrix4(matrix.compose(new Vector3(x, y, z), quat.setFromEuler(new Euler(0, rotY, 0)), new Vector3(sx, sy, sz)))
    const c = new Color(color)
    const rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
    g.setAttribute('color', new BufferAttribute(rgb, 3))
    this.parts.push(g)
  }
  box(pos, size, color, rotY) {
    this.add(unitBox, pos, size, color, rotY)
  }
  blob(pos, size, color) {
    this.add(unitBlob, pos, size, color)
  }
  build() {
    return mergeGeometries(this.parts)
  }
}

function desk(b, x, y0, z, face, accent) {
  b.box([x, y0 + 0.75, z], [1.7, 0.06, 0.85], '#eceae4')
  b.box([x - 0.8, y0 + 0.37, z], [0.05, 0.74, 0.8], '#b9bcc2')
  b.box([x + 0.8, y0 + 0.37, z], [0.05, 0.74, 0.8], '#b9bcc2')
  b.box([x, y0 + 1.03, z - face * 0.2], [0.55, 0.34, 0.04], '#1b1d22') // monitor
  b.box([x, y0 + 0.45, z + face * 0.85], [0.5, 0.08, 0.5], accent) // chair seat
  b.box([x, y0 + 0.8, z + face * 1.08], [0.5, 0.55, 0.07], accent) // chair back
}

function meetingRoom(b, cornerX, cornerZ, inX, inZ, y0, accent, wood) {
  // room spans 7.5 m from the corner; walls on its two inner sides, with a door gap
  const S = 7.5
  const wallH = 2.8
  const wx = cornerX + inX * S // x of the wall that runs along z
  const wz = cornerZ + inZ * S
  const mx = cornerX + inX * S * 0.5
  const mz = cornerZ + inZ * S * 0.5
  b.box([wx, y0 + wallH / 2, cornerZ + inZ * (S * 0.5 - 1.1)], [0.14, wallH, S - 2.2], accent)
  b.box([mx - inX * 1.1, y0 + wallH / 2, wz], [S - 2.2, wallH, 0.14], accent)
  b.box([mx, y0 + 0.02, mz], [5, 0.03, 3.4], '#4a4f57') // rug
  b.box([mx, y0 + 0.74, mz], [3, 0.07, 1.3], wood) // table
  b.box([mx, y0 + 0.37, mz], [0.2, 0.74, 0.2], '#3a3d42')
  for (const dx of [-1, 0, 1]) {
    for (const dz of [-1, 1]) b.box([mx + dx * 0.95, y0 + 0.45, mz + dz * 1.05], [0.5, 0.08, 0.5], accent)
  }
}

function plant(b, x, y0, z, rng, scale = 1) {
  b.box([x, y0 + 0.25 * scale, z], [0.5 * scale, 0.5 * scale, 0.5 * scale], '#7a5a40')
  const leaf = LEAVES[Math.floor(rng() * LEAVES.length)]
  b.blob([x, y0 + 0.95 * scale, z], [0.5 * scale, 0.55 * scale, 0.5 * scale], leaf)
}

/** Furniture geometry (vertex coloured) and ceiling light panels for one floor. */
export function buildFloorInterior(def) {
  const { floor, y0, top, x, z, kind } = def
  const h = top - y0
  const rng = makeRng(100 + floor)
  const accent = ACCENTS[floor % ACCENTS.length]
  const wood = '#a9794b'
  const b = new Builder()
  const lights = new Builder()

  const cx = (x[0] + x[1]) / 2
  const cz = (z[0] + z[1]) / 2
  const w = x[1] - x[0]
  const d = z[1] - z[0]

  // floor finish + central core (lifts/stairs) with an accent band and lift doors
  b.box([cx, y0 + 0.03, cz], [w, 0.06, d], FLOOR_FINISH[kind === 'lobby' ? 0 : 1 + (floor % 3)])
  b.box([cx, y0 + h / 2, cz], [9, h, 9], '#9a9ea3')
  b.box([cx, y0 + 2.9, cz], [9.04, 0.35, 9.04], accent)
  for (const dx of [-1.6, 1.6]) b.box([cx + dx, y0 + 1.15, cz + 4.53], [1.4, 2.3, 0.06], '#c3c8ce')

  // structural columns
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box([cx + sx * 12.5, y0 + h / 2, cz + sz * 12.5], [0.7, h, 0.7], '#d4d2cc')

  // ceiling light panels on a grid, skipping the core
  for (let px = x[0] + 2.4; px < x[1] - 1; px += 4.2) {
    for (let pz = z[0] + 2.4; pz < z[1] - 1; pz += 4.2) {
      if (Math.abs(px - cx) < 5 && Math.abs(pz - cz) < 5) continue
      lights.box([px, top - 0.06, pz], [1.3, 0.04, 0.6], '#ffffff')
    }
  }

  if (kind === 'lobby') {
    // reception desk with an accent feature wall behind it
    b.box([cx, y0 + 0.55, cz + 8], [6, 1.1, 1.2], wood)
    b.box([cx, y0 + 1.12, cz + 8], [6.1, 0.06, 1.3], accent)
    b.box([cx, y0 + 1.6, cz + 10.4], [9, 3.2, 0.2], accent)
    // lounge seating either side of the entrance
    for (const sx of [-1, 1]) {
      for (const k of [0, 1]) {
        const sx0 = cx + sx * 11
        const sz0 = cz - 9 - k * 5
        b.box([sx0, y0 + 0.28, sz0], [2.4, 0.45, 0.95], accent)
        b.box([sx0, y0 + 0.65, sz0 - 0.4], [2.4, 0.5, 0.2], accent)
        b.box([sx0, y0 + 0.2, sz0 + 1.6], [1.1, 0.4, 0.7], wood)
      }
    }
    for (let i = 0; i < 8; i++) plant(b, x[0] + 1.6 + (i % 4) * ((w - 3.2) / 3), y0, i < 4 ? z[0] + 1.6 : z[1] - 1.6, rng, 1.5)
  } else {
    // meeting rooms in the four corners, open-plan desks everywhere else
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        meetingRoom(b, sx < 0 ? x[0] + 0.3 : x[1] - 0.3, sz < 0 ? z[0] + 0.3 : z[1] - 0.3, -sx, -sz, y0, accent, wood)
      }
    }
    let row = 0
    for (let pz = z[0] + 2.4; pz < z[1] - 1.5; pz += 3.4, row++) {
      for (let px = x[0] + 2.4; px < x[1] - 1.5; px += 3.8) {
        if (Math.abs(px - cx) < 7.6 && Math.abs(pz - cz) < 7.6) continue // core + circulation
        const nearX = Math.min(px - x[0], x[1] - px) < 9.4
        const nearZ = Math.min(pz - z[0], z[1] - pz) < 9.4
        if (nearX && nearZ) continue // meeting-room corners
        desk(b, px, y0, pz, row % 2 ? 1 : -1, accent)
      }
    }
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6
      plant(b, x[0] + 1.1 + t * (w - 2.2), y0, i % 2 ? z[0] + 1 : z[1] - 1, rng)
    }
  }

  return { furniture: b.build(), lights: lights.build() }
}
