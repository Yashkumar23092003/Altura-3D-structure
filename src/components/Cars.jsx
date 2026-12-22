import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Matrix4, Object3D } from 'three'
import deco from '../data/deco.json'
import { shadowBus, skyState, useStore } from '../store.js'
import { CAR_COLORS } from '../lib/themes.js'
import { makeRng } from '../lib/textures.js'
import { buildLanes, carPose, spawnTraffic } from '../lib/traffic.js'

const PARKED = deco.cars // [x, y, z, rotation, colourIndex]
const LANES = buildLanes(deco.dashes)
const TRAFFIC = spawnTraffic(LANES, makeRng(5))
const TOTAL = PARKED.length + TRAFFIC.length

// each car is three boxes: body, glass cabin, dark underbody
const PARTS = [
  { size: [1.8, 0.65, 4.2], lift: 0.62, material: { metalness: 0.6, roughness: 0.3 }, tinted: true },
  { size: [1.65, 0.55, 2.2], lift: 1.2, material: { color: '#1c2630', metalness: 0.8, roughness: 0.1 } },
  { size: [1.9, 0.5, 2.9], lift: 0.3, material: { color: '#141414' } },
]

const dummy = new Object3D()
const offset = new Matrix4()
const world = new Matrix4()

/** Writes a car (or a light attached to it) into slot i of an instanced mesh. */
function place(mesh, i, x, y, z, rot, local) {
  dummy.position.set(x, y, z)
  dummy.rotation.set(0, rot, 0)
  dummy.updateMatrix()
  world.copy(dummy.matrix)
  if (local) world.multiply(offset.makeTranslation(local[0], local[1], local[2]))
  mesh.setMatrixAt(i, world)
}

const HEAD = [[-0.65, 0.75, 2.12], [0.65, 0.75, 2.12]]
const TAIL = [[-0.65, 0.8, -2.12], [0.65, 0.8, -2.12]]
const headColor = new Color('#fff1c4')
const tailColor = new Color('#ff2a2a')

export default function Cars() {
  const traffic = useStore((s) => s.traffic)
  const parts = [useRef(), useRef(), useRef()]
  const head = useRef()
  const tail = useRef()
  const lastGlow = useRef(-1)

  useLayoutEffect(() => {
    const tint = new Color()
    PARKED.forEach(([x, y, z, rot, c], i) => {
      PARTS.forEach((p, k) => place(parts[k].current, i, x, y + p.lift, z, rot))
      parts[0].current.setColorAt(i, tint.set(CAR_COLORS[c]))
    })
    TRAFFIC.forEach((car, j) => {
      parts[0].current.setColorAt(PARKED.length + j, tint.set(car.color))
    })
    parts.forEach((r) => (r.current.instanceMatrix.needsUpdate = true))
    parts[0].current.instanceColor.needsUpdate = true
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // moving traffic needs the shadow map refreshed as it moves
  useEffect(() => {
    if (!traffic) return
    shadowBus.animating++
    return () => void shadowBus.animating--
  }, [traffic])

  useFrame(({ clock }) => {
    parts.forEach((r) => (r.current.count = traffic ? TOTAL : PARKED.length))
    head.current.visible = tail.current.visible = traffic
    if (!traffic) return

    const t = clock.elapsedTime
    TRAFFIC.forEach((car, j) => {
      const pose = carPose(LANES[car.laneIndex], car, t)
      const i = PARKED.length + j
      PARTS.forEach((p, k) => place(parts[k].current, i, pose.x, pose.y + p.lift, pose.z, pose.rot))
      HEAD.forEach((l, n) => place(head.current, j * 2 + n, pose.x, pose.y, pose.z, pose.rot, l))
      TAIL.forEach((l, n) => place(tail.current, j * 2 + n, pose.x, pose.y, pose.z, pose.rot, l))
    })
    parts.forEach((r) => (r.current.instanceMatrix.needsUpdate = true))
    head.current.instanceMatrix.needsUpdate = tail.current.instanceMatrix.needsUpdate = true

    // lights are dim by day and bloom brightly at night
    if (skyState.night !== lastGlow.current) {
      lastGlow.current = skyState.night
      const glow = 0.5 + skyState.night * 5
      head.current.material.color.copy(headColor).multiplyScalar(glow)
      tail.current.material.color.copy(tailColor).multiplyScalar(glow * 0.7)
    }
  })

  return (
    <group>
      {PARTS.map((p, k) => (
        <instancedMesh key={k} ref={parts[k]} args={[null, null, TOTAL]} castShadow receiveShadow frustumCulled={false}>
          <boxGeometry args={p.size} />
          <meshStandardMaterial color="#ffffff" {...p.material} />
        </instancedMesh>
      ))}
      <instancedMesh ref={head} args={[null, null, TRAFFIC.length * 2]} frustumCulled={false}>
        <boxGeometry args={[0.35, 0.2, 0.1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={tail} args={[null, null, TRAFFIC.length * 2]} frustumCulled={false}>
        <boxGeometry args={[0.35, 0.16, 0.1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
