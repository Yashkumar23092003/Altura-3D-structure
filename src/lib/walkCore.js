import { BoxGeometry } from 'three'
import { CORE } from '../data/plans.js'
import { mapper } from './plan.js'

/**
 * The lift and stair core at eye level, measured off the PDF line work of the 4th floor, ground
 * floor and basement 1 sheets and Section A-A. Positions are 4th floor plan pixels, as in CORE.
 */
const { X, Z } = mapper(CORE.anchor)
const rect = (x0, y0, x1, y1) => [X(x0), Z(y0), X(x1), Z(y1)]

/** Open wells, cut out of the floor and ceiling slabs; a touch oversize, so slab edges stay inside the walls. */
export const WELLS = [rect(698, 915, 822, 1024), rect(650, 1064, 822, 1175)]
/** On the ground floor the stair to the basement also steps down just inside its opening. */
export const GROUND_WELL = rect(698, 897, 730, 915)

/* Edges of the flights: Stair 1 wraps a well, Stair 2 is a dog-leg with a step across each end landing. */
const [W1, E1, N1, S1] = [737, 782.4, 953.5, 984]
const [W2, E2, N2, S2] = [701.5, 770.1, 1116, 1123.6]
const EAST = [E1, 820.6]
const NORTH2 = [1065.6, N2]
const SOUTH2 = [S2, 1173.6]

/**
 * A stair is `risers` to the storey, starting `first` risers above the floor. A flight is
 * [axis, from, to, side, risers], running along x or y within the band `side`; a landing is
 * [x0, y0, x1, y1, risers above the floor].
 */
const stair1 = (risers, first = 0, door = 914) => ({
  risers,
  first,
  centre: [759.7, 968.7],
  flights: [
    ['y', N1, S1, EAST, 5], ['x', E1, W1, [S1, 1022.2], 7], ['y', S1, N1, [700.2, W1], 5], ['x', W1, E1, [916.5, N1], 7],
  ],
  landings: [
    [E1, door, 820.6, N1, first], [E1, S1, 820.6, 1022.2, first + 5], [700.2, S1, W1, 1022.2, first + 12], [700.2, 916.5, W1, N1, first + 17],
  ],
})
const stair2 = (risers, first = 0, door = 1176) => ({
  risers,
  first,
  centre: [735.8, 1119.8],
  flights: [
    ['y', S2, N2, [E2, 820.6], 2], ['x', E2, W2, NORTH2, 10], ['y', N2, S2, [652.3, W2], 2], ['x', W2, E2, SOUTH2, 10],
  ],
  landings: [
    [E2, S2, 820.6, door, first], [E2, 1065.6, 820.6, N2, first + 2], [652.3, 1065.6, W2, N2, first + 12], [652.3, S2, W2, 1173.6, first + 14],
  ],
})
const TYPICAL = [stair1(24), stair2(24)]
/** Ground to 1st floor: 25 risers, the first of them at the fire door. */
const GROUND_UP = [stair1(25, 1, 911), stair2(25, 1, 1181)]
/** Basement 1 to ground: 19 risers from -3.00 and 24 from -3.35, coming up on the west side. */
const BASEMENT = [
  {
    risers: 19, first: 0, rise: 3.3, centre: [759.7, 968.7],
    flights: [['y', N1, S1, EAST, 5], ['x', E1, W1, [S1, 1022.2], 7], ['y', S1, N1, [700.2, W1], 5], ['y', 904.6, 897, [700.2, 730], 2]],
    landings: [[E1, 916.5, 820.6, N1, 0], [E1, S1, 820.6, 1022.2, 5], [700.2, S1, W1, 1022.2, 12], [700.2, 916.5, W1, N1, 17], [700.2, 904.6, 730, 916.5, 17]],
  },
  {
    risers: 24, first: 0, rise: 3.65, centre: [735.8, 1119.8],
    flights: [['x', W2, E2, SOUTH2, 10], ['y', S2, N2, [E2, 820.6], 2], ['x', E2, W2, NORTH2, 10], ['y', N2, S2, [652.3, W2], 2]],
    landings: [[652.3, S2, W2, 1173.6, 0], [E2, S2, 820.6, 1173.6, 10], [E2, 1065.6, 820.6, N2, 12], [652.3, 1065.6, W2, N2, 22], [652.3, S2, W2, 1173.6, 24]],
  },
]
const BASEMENT_DEPTH = 3.65

/** Enclosing walls as centre lines; on the ground floor two stop short, leaving the way down open. */
const enclosure = (ground) => [
  [695.5, ground ? 894 : 912, 695.5, 1025], [695.5, 1025, 824, 1025], [824, 897, 824, 1025], [ground ? 733 : 695.5, 912, 788, 912],
  [647, 1062, 647, ground ? 1191 : 1177], [647, 1062, 824, 1062], [824, 1062, 824, 1195], [ground ? 685 : 647, 1177, 788, 1177],
]
const DOORS = [{ y: 897.7, x0: 790.5, x1: 820.6, into: 1 }, { y: 1194.8, x0: 790.5, x1: 820.6, into: -1 }]

/** Where a visitor cannot stand: everything but the landings level with the floor. */
const BLOCKED = [[700.2, 916.5, E1, 1022.2], [E1, N1, 820.6, 1022.2], [652.3, 1065.6, E2, 1173.6], [E2, 1065.6, 820.6, N2]]
const BLOCKED_GROUND = [[700.2, 897, E1, 1022.2], [E1, N1, 820.6, 1022.2], [652.3, 1065.6, 820.6, S2], [W2, S2, E2, 1173.6]]

/** Walls between the way up and the way down: [x0, y0, x1, y1, height, starts in the basement]. */
const DIVIDERS = [
  [736.6, 916.5, 740.5, N1, 2.85, true], [778.3, 916.5, 782.2, N1, 3.85, false],
  [701.5, S2, 705.5, 1173.6, 2.4, true], [765.2, S2, 769.5, 1173.6, 3.85, false],
]

const ductDoors = (ground) => [
  ...(ground ? [[734, 756], [762, 784]] : [[703, 725.5], [733.7, 756], [763, 785.4]]).map(([x0, x1]) => ({ x0, x1, y: 894.6, face: -1 })),
  ...(ground ? [[685.5, 708.5], [719, 743], [757.6, 782]] : [[668, 691.5], [718.5, 742], [759.6, 783]]).map(([x0, x1]) => ({ x0, x1, y: 1196, face: 1 })),
]

/** A straight bar between two points, for sloping handrails. */
function bar(k, finish, [ax, ay, az], [bx, by, bz], t = 0.05) {
  const [dx, dy, dz] = [bx - ax, by - ay, bz - az]
  const flat = Math.hypot(dx, dz)
  const g = new BoxGeometry(Math.hypot(flat, dy), t, t).rotateZ(Math.atan2(dy, flat)).rotateY(Math.atan2(-dz, dx))
  k.at(0, 0, 0, [0, 1]).add(finish, g, [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2], [1, 1, 1])
}

function block(k, finish, [x0, z0, x1, z1], y0, y1) {
  k.at((x0 + x1) / 2, y0, (z0 + z1) / 2, [0, 1]).box(finish, [0, (y1 - y0) / 2, 0], [Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)])
}

/** One storey of flights and landings, from the floor at `y` up through `rise`. */
function storey(k, stair, y, rise) {
  const r = rise / stair.risers
  let count = stair.first
  for (const [axis, from, to, side, risers] of stair.flights) {
    // the last riser of a flight is the edge of the landing, so there is one tread fewer than risers
    const treads = risers - 1
    const across = (a, b) => (axis === 'x' ? rect(Math.min(a, b), side[0], Math.max(a, b), side[1]) : rect(side[0], Math.min(a, b), side[1], Math.max(a, b)))
    for (let i = 0; i <= treads; i++) {
      const a = from + ((to - from) * i) / treads
      const top = y + (count + i + 1) * r
      if (i < treads) block(k, 'stone', across(a, a + (to - from) / treads), top - r - 0.14, top)
      else block(k, 'stone', across(a - 0.3, a + 0.3), top - r - 0.14, top) // riser up to the landing
      block(k, 'bronze', across(a - 0.7, a + 0.7), top + (i < treads ? -0.025 : 0.012), top + (i < treads ? 0.004 : 0.04))
    }
    if (risers > 2) {
      // balustrade on the well side of the flight
      const mid = stair.centre[axis === 'x' ? 1 : 0]
      const well = Math.abs(side[0] - mid) < Math.abs(side[1] - mid) ? side[0] : side[1]
      const at = (p, h) => (axis === 'x' ? [X(p), h, Z(well)] : [X(well), h, Z(p)])
      const [low, high] = [y + (count + 1) * r, y + (count + risers) * r]
      bar(k, 'bronze', at(from, low + 0.9), at(to, high + 0.9))
      bar(k, 'dark', at(from, low + 0.12), at(to, high + 0.12), 0.03)
      const posts = treads * 2
      for (let i = 1; i < posts; i++) {
        const f = i / posts
        const h = low + (high - low) * f
        bar(k, 'dark', at(from + (to - from) * f, h + 0.12), at(from + (to - from) * f, h + 0.9), 0.016)
      }
      for (const [p, h] of [[from, low], [to, high]]) bar(k, 'dark', at(p, h - r), at(p, h + 0.9), 0.045)
    }
    count += risers
  }
  for (const [x0, y0, x1, y1, level] of stair.landings) landing(k, [x0, y0, x1, y1], y + level * r)
}

function landing(k, area, h) {
  block(k, 'stone', rect(...area), h - 0.18, h + 0.035)
}

/** A framed doorway with its leaf standing open, and wall above. */
function doorway(k, { y: cy, x0, x1, into }, y, rise, solid) {
  const [a, b, z] = [X(x0), X(x1), Z(cy)]
  block(k, 'plaster', [a, z - 0.08, b, z + 0.08], y + 2.4, y + rise)
  for (const x of [a + 0.03, b - 0.03]) block(k, 'bronze', [x - 0.04, z - 0.11, x + 0.04, z + 0.11], y, y + 2.4)
  block(k, 'bronze', [a, z - 0.11, b, z + 0.11], y + 2.36, y + 2.44)
  // leaf swung back against the wall on the hinge side, out of the way
  block(k, 'timber', [b - 0.1, z + into * 0.1, b - 0.055, z + into * (b - a)], y + 0.04, y + 2.35)
  solid.push([a - 0.05, z - 0.1, a + 0.05, z + 0.1])
}

/**
 * Draws both stairs, their enclosures and the duct doors on the floor at `y`. `up` and `down` are
 * the heights to the next floor and the one below; `height` is floor to ceiling on this one.
 */
export function buildStairs(k, { floor, y, up, down, height, solid }) {
  const ground = floor === 0
  const depth = ground ? BASEMENT_DEPTH : down
  const top = y + (up ? up + height : height)
  if (ground) BASEMENT.forEach((s) => storey(k, s, y - s.rise, s.rise))
  else (floor === 1 ? GROUND_UP : TYPICAL).forEach((s) => storey(k, s, y - down, down))
  if (up) (ground ? GROUND_UP : TYPICAL).forEach((s) => storey(k, s, y, up))
  else for (const { landings: [[x0, y0, x1, y1]] } of TYPICAL) landing(k, [x0, y0, x1, y1], y)

  for (const [ax, ay, bx, by] of enclosure(ground)) {
    const t = 0.16 // just thicker than the concrete, so the enclosure has no seams
    const area = [X(ax) - t, Z(ay) - t, X(bx) + t, Z(by) + t]
    block(k, 'plaster', area, y - depth, top)
    solid.push(area)
  }
  for (const d of DOORS) doorway(k, d, y, height, solid)
  solid.push(...(ground ? BLOCKED_GROUND : BLOCKED).map((b) => rect(...b)))
  for (const well of WELLS) {
    block(k, 'stone', well, y - depth - 0.2, y - depth) // bottom of the view down
    block(k, 'plaster', well, top, top + 0.1) // the core is roofed even on the open terrace
  }

  // front of the service ducts, and their end walls beside the stair doors
  const partition = (area, from = y, to = y + height) => {
    block(k, 'plaster', rect(...area), from, to)
    solid.push(rect(...area))
  }
  partition([ground ? 730 : 699, 895.6, 790.5, 899])
  partition([ground ? 681 : 650, 1192, 790.5, 1195])
  partition([786.5, 899, 790.5, 912])
  partition([786.5, 1177, 790.5, 1192])
  if (ground) {
    for (const [x0, y0, x1, y1, h, deep] of DIVIDERS) partition([x0, y0, x1, y1], deep ? y - depth : y - 0.2, y + h)
    partition([728.9, 895.4, 736.6, 916.5], y - 0.6) // beside the two openings down to the basement
    partition([680.8, 1172, 685, 1195.2])
    // carried over the openings, where the upper floors have the full wall
    for (const area of [[699, 895.6, 730, 899], [699, 909, 734, 915], [650, 1192, 681, 1195], [650, 1174, 685, 1180]]) {
      block(k, 'plaster', rect(...area), y + 2.4, y + height)
    }
    for (const area of [[699, 909, 734, 915], [650, 1174, 685, 1180]]) block(k, 'plaster', rect(...area), y + height, top)
  }

  for (const { x0, x1, y: at, face } of ductDoors(ground)) {
    const [a, b] = [X(x0), X(x1)]
    k.at((a + b) / 2, y, Z(at), [0, face])
    for (const s of [-1, 1]) {
      k.box('timber', [(s * (b - a)) / 4, 1.05, 0], [(b - a) / 2 - 0.015, 2.1, 0.04])
      k.box('bronze', [s * 0.05, 1.05, 0.035], [0.02, 0.18, 0.03])
    }
    k.box('bronze', [0, 2.13, 0], [b - a + 0.08, 0.06, 0.07])
  }
}
