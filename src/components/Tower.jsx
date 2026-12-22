import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, Color, Mesh, MathUtils, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three'
import { shadowBus, skyState, useStore } from '../store.js'
import { getMaterials } from '../lib/materials.js'
import { THEMES } from '../lib/themes.js'
import { makeRng } from '../lib/textures.js'
import { FLOORS, buildFloorInterior } from '../lib/interior.js'

const URL = `${import.meta.env.BASE_URL}models/tower.glb`
const DROP_HEIGHT = 34 // metres each floor falls from
const FLOOR_DELAY = 0.16 // seconds between floors
const FLOOR_TIME = 0.9
const HIDE_HEIGHT = 40 // how far unwanted floors lift away
const ROOF_FLOORS = { terrace: 13, top: 14, roof: 15 }

/** "07F" -> 7, "GF" -> 0, "terrace" -> 13 ... so floors can build bottom to top. */
function floorIndex(prefix) {
  if (prefix in ROOF_FLOORS) return ROOF_FLOORS[prefix]
  if (prefix.startsWith('GF')) return 0
  return parseInt(prefix, 10) || 0
}

const colors = new Map()
const colorOf = (hex) => colors.get(hex) ?? colors.set(hex, new Color(hex)).get(hex)

const lightWarm = new Color("#ffe2b0")

const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2)

/** Swaps Meshy's materials for our own and collects what we animate. */
function prepare(root) {
  const mats = getMaterials().tower
  const rng = makeRng(23)
  const parts = []
  const glass = []

  root.traverse((mesh) => {
    if (!mesh.isMesh) return
    const name = mesh.name.includes('__') ? mesh.name : mesh.parent.name
    const [prefix, rawKind] = name.split('__')
    const kind = rawKind.replace(/_\d+$/, '')
    if (!mats[kind]) return

    let material = mats[kind]
    if (kind === 'glass') {
      material = mats.glass.clone()
      // some floors are "occupied" and light up at night
      glass.push({ floor: floorIndex(prefix), material, lit: rng() < 0.2 ? 0 : 0.45 + rng() * 0.55, phase: rng() * 6.28 })
    }
    mesh.material = material
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.visible = false // revealed by the build animation
    parts.push({ mesh, floor: floorIndex(prefix), baseY: mesh.position.y, lift: 0, kind, material })
  })

  // furnished interior, one pair of meshes per floor (assumed layout, see lib/interior.js)
  const litByFloor = Object.fromEntries(glass.map((g) => [g.floor, g.lit]))
  const interiors = FLOORS.map((def) => {
    const { furniture, lights } = buildFloorInterior(def)
    const furnMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: '#ffd9a0', emissiveIntensity: 0 })
    const lightMat = new MeshBasicMaterial({ toneMapped: false })
    for (const [geo, material] of [[furniture, furnMat], [lights, lightMat]]) {
      const mesh = new Mesh(geo, material)
      mesh.visible = false // revealed with its floor by the build animation
      root.add(mesh)
      parts.push({ mesh, floor: def.floor, baseY: 0, lift: 0, kind: 'interior', material })
    }
    return { furnMat, lightMat, lit: litByFloor[def.floor] ?? 0.8 }
  })

  const box = new Box3().setFromObject(root)
  return { parts, glass, interiors, top: box.getCenter(new Vector3()).setY(box.max.y) }
}

export default function Tower() {
  const gltf = useGLTF(URL)
  const root = useMemo(() => gltf.scene.clone(true), [gltf])
  const { parts, glass, interiors, top } = useMemo(() => prepare(root), [root])
  const beacon = useRef()
  const mast = useRef()
  const build = useRef({ start: null, done: false })
  const buildKey = useStore((s) => s.buildKey)

  useEffect(() => {
    build.current = { start: null, done: false } // (re)start the animation
    parts.forEach((p) => (p.mesh.visible = false))
  }, [buildKey, parts])

  useFrame(({ clock }, dt) => {
    const now = clock.elapsedTime
    const b = build.current

    // --- floor-by-floor build-up, plus floor selection (cutaway / single floor) ---
    const { floor: selected, floorMode } = useStore.getState()
    b.start ??= now + 0.4
    let moving = !b.done
    let allBuilt = true
    for (const p of parts) {
      const t = (now - b.start - p.floor * FLOOR_DELAY) / FLOOR_TIME
      const built = t > 0
      if (t < 1) allBuilt = false

      // floors that are not wanted slide up and away; wanted ones slide back
      const wanted = selected === null || (floorMode === 'only' ? p.floor === selected : p.floor <= selected)
      const liftTarget = wanted ? 0 : HIDE_HEIGHT
      const dLift = liftTarget - p.lift
      if (Math.abs(dLift) > 0.01) {
        p.lift += dLift * (1 - Math.exp(-dt * 6))
        moving = true
      } else p.lift = liftTarget

      const drop = built ? (1 - easeOutBack(Math.min(t, 1))) * DROP_HEIGHT : 0
      p.mesh.visible = built && p.lift < HIDE_HEIGHT * 0.97
      p.mesh.position.y = p.baseY + drop + p.lift
    }
    if (allBuilt) b.done = true
    if (moving) shadowBus.dirty = true

    // --- smooth colour theme + night-time window glow ---
    const theme = THEMES[useStore.getState().theme]
    const ease = 1 - Math.exp(-dt * 4)
    for (const p of parts) if (theme[p.kind]) p.material.color.lerp(colorOf(theme[p.kind]), ease)
    for (const f of interiors) {
      // lit floors glow warmly at night; panels are pale by day
      f.furnMat.emissiveIntensity = skyState.night * f.lit * 0.25
      const k = 0.3 + skyState.night * (f.lit * 3.5 - 0.3)
      f.lightMat.color.copy(lightWarm).multiplyScalar(k)
    }
    for (const g of glass) {
      const flicker = 0.88 + 0.12 * Math.sin(now * 0.7 + g.phase)
      g.material.emissiveIntensity = skyState.night * g.lit * flicker * 1.6
    }

    // --- aviation beacon on the roof ---
    if (beacon.current) {
      beacon.current.visible = mast.current.visible = b.done && selected === null
      const pulse = 0.5 + 0.5 * Math.sin(now * 2.4)
      beacon.current.material.color.setRGB(1.5 + pulse * 3, 0.1, 0.1)
      beacon.current.scale.setScalar(MathUtils.lerp(0.7, 1.15, pulse))
    }
  })

  return (
    <group>
      <primitive object={root} />
      <mesh ref={mast} position={[top.x, top.y + 1.5, top.z]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 3, 6]} />
        <meshStandardMaterial color="#9aa0a6" metalness={0.8} roughness={0.4} />
      </mesh>
      <mesh ref={beacon} position={[top.x, top.y + 3.1, top.z]} visible={false}>
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
    </group>
  )
}

useGLTF.preload(URL)
