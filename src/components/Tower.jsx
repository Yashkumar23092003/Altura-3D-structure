import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Color, Mesh, MathUtils, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { CLEAN, shadowBus, skyState, useStore } from '../store.js'
import { getMaterials } from '../lib/materials.js'
import { THEMES } from '../lib/themes.js'
import { makeRng } from '../lib/textures.js'
import { FLOORS, buildFloorInterior } from '../lib/interior.js'
import { ROOF_TOP, buildRooftop } from '../lib/rooftop.js'
import { GROUND_WELL, WELLS } from '../lib/walkCore.js'

const URL = `${import.meta.env.BASE_URL}models/tower.glb`
const DROP_HEIGHT = 34 // metres each floor falls from
const FLOOR_DELAY = 0.16 // seconds between floors
const FLOOR_TIME = 0.9
const HIDE_HEIGHT = 40 // how far unwanted floors lift away
const REPLACED = new Set(['12F__wall', 'top__wall', 'roof__wall']) // did not match the terrace sheet, see lib/rooftop.js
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
const glassDay = new Color('#ffcf8a')
const glassEvening = new Color('#ff9f45')

const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2)

const bays = { value: 0 } // 1 = light the glass bay by bay (showcase), 0 = whole floor evenly

/** Gives each window bay its own brightness, so lit floors look lived in from outside. */
function lightBays(material, floor) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBays = bays
    shader.uniforms.uFloor = { value: floor }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorld;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvWorld = (modelMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorld;\nuniform float uBays;\nuniform float uFloor;')
      .replace(
        '#include <emissivemap_fragment>',
        `vec2 bay = floor(vWorld.xz / 2.13 + 0.01);
        float r = fract(sin(dot(vec3(bay, uFloor), vec3(12.99, 78.23, 37.72))) * 43758.55);
        float shop = step(uFloor, 2.5); // the podium keeps its lights on
        float room = fract(sin(dot(vec3(floor(bay / 3.0), uFloor), vec3(41.3, 17.9, 93.1))) * 24634.63);
        totalEmissiveRadiance *= mix(1.0, (0.25 + 0.75 * r) * max(shop, smoothstep(0.12, 0.6, room)) * 1.5, uBays);`,
      )
  }
  return material
}

const wellsOpen = { value: 0 } // 1 = cut the stair wells out of the tower (while indoors), 2 = on the ground floor

/** Leaves the stair wells clear, so the walk-in stairs are not buried in slabs and plan-view stairs. */
function cutWells(material) {
  if (material.userData.wells) return material
  material.userData.wells = true
  const before = material.onBeforeCompile
  const [inWell, inGroundWell] = [WELLS, [GROUND_WELL]].map((wells) => wells.map((r) => {
    const [x0, z0, x1, z1] = r.map((n) => n.toFixed(3))
    return `(vWell.x > ${x0} && vWell.x < ${x1} && vWell.y > ${z0} && vWell.y < ${z1})`
  }).join(' || '))
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.uniforms.uWells = wellsOpen
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWell;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWell = (modelMatrix * vec4(transformed, 1.0)).xz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWell;\nuniform float uWells;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (uWells > 0.5 && (${inWell}) || uWells > 1.5 && ${inGroundWell}) discard;`)
  }
  material.customProgramCacheKey = () => `wells:${before.toString()}`
  material.needsUpdate = true
  return material
}

/** Swaps Meshy's materials for our own and collects what we animate. */
function prepare(root) {
  const mats = getMaterials().tower
  const rng = makeRng(23)
  const parts = []
  const glass = []

  root.traverse((mesh) => {
    if (!mesh.isMesh) return
    const name = mesh.name.includes('__') ? mesh.name : mesh.parent.name
    if (REPLACED.has(name)) {
      mesh.visible = false
      return
    }
    const [prefix, rawKind] = name.split('__')
    const kind = rawKind.replace(/_\d+$/, '')
    if (!mats[kind]) return

    let material = mats[kind]
    if (kind === 'glass') {
      material = lightBays(mats.glass.clone(), floorIndex(prefix))
      // some floors are "occupied" and light up at night
      glass.push({ floor: floorIndex(prefix), material, lit: rng() < 0.2 ? 0 : 0.45 + rng() * 0.55, phase: rng() * 6.28 })
    }
    mesh.material = material
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.visible = false // revealed by the build animation
    parts.push({ mesh, floor: floorIndex(prefix), baseY: mesh.position.y, lift: 0, kind, material })
  })

  for (const { floor, kind, geometry } of buildRooftop()) {
    let material = mats[kind]
    if (kind === 'glass') {
      material = lightBays(mats.glass.clone(), 12)
      glass.push({ floor: 12, material, lit: 0.8, phase: 0 })
    }
    const mesh = new Mesh(geometry, material)
    mesh.castShadow = kind !== 'glass'
    mesh.receiveShadow = true
    mesh.visible = false
    root.add(mesh)
    parts.push({ mesh, floor, baseY: 0, lift: 0, kind, material })
  }

  // furnished interior, one pair of meshes per floor (layouts from the drawings, see data/plans.js)
  const litByFloor = Object.fromEntries(glass.map((g) => [g.floor, g.lit]))
  const interiors = FLOORS.map((def) => {
    const { furniture, lights, voids } = buildFloorInterior(def)
    const furnMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: '#ffd9a0', emissiveIntensity: 0 })
    const lightMat = new MeshBasicMaterial({ toneMapped: false })
    for (const [geo, material] of [[furniture, furnMat], [lights, lightMat], [voids, furnMat]]) {
      if (!geo) continue
      const mesh = new Mesh(geo, material)
      mesh.visible = false // revealed with its floor by the build animation
      root.add(mesh)
      parts.push({ mesh, floor: def.floor, baseY: 0, lift: 0, kind: 'interior', material, ceiling: material === lightMat, planOnly: geo === voids })
    }
    return { furnMat, lightMat, lit: litByFloor[def.floor] ?? 0.8 }
  })

  for (const p of parts) if (p.kind !== 'glass') cutWells(p.material)
  return { parts, glass, interiors }
}

/** The walk-in rooms replace the cut-down plan model; so do its walls below the roofs. */
const hiddenIndoors = (p, inside) =>
  inside !== null && ((p.kind === 'interior' && p.floor === inside) || (inside === 12 && p.floor === 14))

export default function Tower() {
  const gltf = useGLTF(URL)
  const root = useMemo(() => gltf.scene.clone(true), [gltf])
  const { parts, glass, interiors } = useMemo(() => prepare(root), [root])
  const beacon = useRef()
  const mast = useRef()
  const wasInside = useRef(null)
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
    const { floor: chosen, floorMode, mode, stage, pick } = useStore.getState()
    const showcase = mode === 'showcase'
    const inside = showcase && stage === 'inside' ? pick : null
    const selected = showcase ? null : chosen
    bays.value = showcase ? 1 : 0
    wellsOpen.value = inside === null ? 0 : inside === 0 ? 2 : 1
    b.start ??= now + 0.4
    let moving = !b.done
    let allBuilt = true
    for (const p of parts) {
      // nobody should walk into a floor that is still falling into place
      const t = CLEAN || (showcase && stage !== 'hero') ? 1 : (now - b.start - p.floor * FLOOR_DELAY) / FLOOR_TIME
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
      // ceiling panels would cover the plan of the floor being looked at
      p.mesh.visible = built && p.lift < HIDE_HEIGHT * 0.97 && !(p.ceiling && p.floor === selected) && !(p.planOnly && p.floor !== selected) && !hiddenIndoors(p, inside)
      p.mesh.position.y = p.baseY + drop + p.lift
    }
    if (allBuilt) b.done = true
    if (inside !== wasInside.current) {
      // let the sun in through the glass of the floor being visited
      wasInside.current = inside
      for (const p of parts) if (p.kind === 'glass') p.mesh.castShadow = p.floor !== inside
      moving = true
    }
    if (moving) shadowBus.dirty = true

    // --- smooth colour theme + night-time window glow ---
    const theme = THEMES[useStore.getState().theme]
    const ease = 1 - Math.exp(-dt * 4)
    for (const p of parts) if (theme[p.kind]) p.material.color.lerp(colorOf(theme[p.kind]), ease)
    for (const f of interiors) {
      // lit floors glow warmly at night; panels are pale by day
      f.furnMat.emissiveIntensity = skyState.lamps * f.lit * 0.25
      const k = 0.3 + skyState.lamps * (f.lit * 3.5 - 0.3)
      f.lightMat.color.copy(lightWarm).multiplyScalar(k)
    }
    const { fins } = getMaterials().tower
    fins.emissive.copy(glassEvening) // uplighters behind the crown
    fins.emissiveIntensity = showcase ? skyState.lamps * 0.16 : 0
    for (const g of glass) {
      g.material.emissive.copy(showcase ? glassEvening : glassDay)
      const flicker = 0.88 + 0.12 * Math.sin(now * 0.7 + g.phase)
      g.material.emissiveIntensity = g.floor === inside ? 0 : skyState.lamps * (showcase && g.floor < 3 ? 0.95 : g.lit) * flicker * (showcase ? 1.9 : 1.6)
      g.material.roughness = g.floor === inside ? 0.75 : 0.08 // no lamp glare on the panes from indoors
      g.material.opacity = g.floor === inside ? 0.1 : showcase ? 0.55 : 0.38
    }

    // --- aviation beacon on the roof ---
    if (beacon.current) {
      beacon.current.visible = mast.current.visible = b.done && selected === null && inside === null
      const pulse = 0.5 + 0.5 * Math.sin(now * 2.4)
      beacon.current.material.color.setRGB(1.5 + pulse * 3, 0.1, 0.1)
      beacon.current.scale.setScalar(MathUtils.lerp(0.7, 1.15, pulse))
    }
  })

  return (
    <group>
      <primitive object={root} />
      <mesh ref={mast} position={[ROOF_TOP[0], ROOF_TOP[1] + 1.5, ROOF_TOP[2]]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 3, 6]} />
        <meshStandardMaterial color="#9aa0a6" metalness={0.8} roughness={0.4} />
      </mesh>
      <mesh ref={beacon} position={[ROOF_TOP[0], ROOF_TOP[1] + 3.1, ROOF_TOP[2]]} visible={false}>
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
    </group>
  )
}

useGLTF.preload(URL)
