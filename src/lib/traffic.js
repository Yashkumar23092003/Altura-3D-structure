import { CAR_COLORS } from './themes.js'

const MAX_GAP = 14 // metres; larger jumps between lane dashes start a new road
const MIN_POINTS = 8
const LANE_OFFSET = 1.9 // keep to the left of the centre line (India)

/** Chains the lane-marking dashes into continuous road polylines. */
export function buildLanes(dashes) {
  const roads = []
  let cur = [dashes[0]]
  for (let i = 1; i < dashes.length; i++) {
    const a = dashes[i - 1]
    const b = dashes[i]
    if (Math.hypot(a[0] - b[0], a[2] - b[2]) < MAX_GAP) cur.push(b)
    else {
      roads.push(cur)
      cur = [b]
    }
  }
  roads.push(cur)

  return roads
    .filter((r) => r.length >= MIN_POINTS)
    .map((pts) => {
      const cum = [0]
      for (let i = 1; i < pts.length; i++) {
        cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]))
      }
      return { pts, cum, length: cum[cum.length - 1] }
    })
}

/** Cars on each lane, both directions. Deterministic via the supplied rng. */
export function spawnTraffic(lanes, rng) {
  const cars = []
  lanes.forEach((lane, laneIndex) => {
    const perDirection = Math.min(5, Math.max(1, Math.floor(lane.length / 70)))
    for (const dir of [1, -1]) {
      for (let k = 0; k < perDirection; k++) {
        cars.push({
          laneIndex,
          dir,
          phase: (k + rng() * 0.8) / perDirection,
          speed: 5 + rng() * 6, // m/s, roughly 18-40 km/h
          color: CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)],
        })
      }
    }
  })
  return cars
}

const out = { x: 0, y: 0, z: 0, rot: 0 }

/** Position and heading of a car after `time` seconds. Returns a shared object. */
export function carPose(lane, car, time) {
  const { pts, cum, length } = lane
  const travelled = (car.phase * length + car.speed * time) % length
  const s = car.dir === 1 ? travelled : length - travelled

  let i = 1
  while (i < cum.length - 1 && cum[i] < s) i++
  const a = pts[i - 1]
  const b = pts[i]
  const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)

  let dx = b[0] - a[0]
  let dz = b[2] - a[2]
  const len = Math.hypot(dx, dz) || 1
  dx = (dx / len) * car.dir
  dz = (dz / len) * car.dir

  out.x = a[0] + (b[0] - a[0]) * f + dz * LANE_OFFSET // left of travel = (dz, -dx)
  out.z = a[2] + (b[2] - a[2]) * f - dx * LANE_OFFSET
  out.y = a[1]
  out.rot = Math.atan2(dx, dz)
  return out
}
