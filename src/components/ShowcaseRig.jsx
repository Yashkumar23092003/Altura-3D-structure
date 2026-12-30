import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { CLEAN, useStore, viewInput } from '../store.js'
import { TOWER_PHOTO, matchPhoto, roomPhoto } from '../lib/photos.js'
import { getWalk } from '../lib/walkthrough.js'
import { youAreHere } from './MiniMap.jsx'

const { clamp, damp, lerp, smootherstep } = MathUtils

/** The tower from the front. Angles are radians round from south (+z) and up from the horizon. */
const FRONT = { angle: -0.72, rise: 0.12, distance: 168, height: 21, fov: 34 }
const TOP = { angle: -0.95, rise: 0.82, distance: 175, height: 24 }
const OPENING_SECONDS = 7
const APPROACH_SECONDS = 2.6
const WALK_FOV = 64
const VEIL_SECONDS = 0.55 // matches .veil in styles.css

const ZOOM = [0.3, 1.7] // closest and furthest, as a share of the normal distance
const RISE = [0.02, 1.35]
const PAN = { side: 60, down: -16, up: 34 } // metres the tower view may be moved off centre
const WALK_SPEED = 3.2 // metres a second
const TURN_SPEED = 1.3 // radians a second, arrow keys
const MOVE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract'])

const a = new Vector3()
const b = new Vector3()
const level = () => ({ x: 0, y: 0, zoom: 1, side: 0, up: 0 })

function orbit(out, { angle, rise, distance, height }) {
  const flat = Math.cos(rise) * distance
  return out.set(Math.sin(angle) * flat, height + Math.sin(rise) * distance, Math.cos(angle) * flat)
}

/** Opening flight, the view of the tower, the flight to a floor, and walking round its rooms. */
export default function ShowcaseRig() {
  const { camera, gl, size } = useThree()
  const stage = useStore((s) => s.stage)
  const pick = useStore((s) => s.pick)
  const stop = useStore((s) => s.stop)
  const still = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(CLEAN))
  const opening = useRef(CLEAN ? CLEAN.at : still.current ? 1 : 0) // 0 above the roof, 1 at the front
  const touched = useRef(false) // the visitor has taken over, so nothing moves by itself any more
  const want = useRef(level()) // where the input has asked the view to go
  const now = useRef(level()) // where it is, easing towards `want`
  const feet = useRef(null) // where the visitor stands in a room, and is walking to
  const flight = useRef(null)
  const look = useRef(new Vector3())

  // --- input: the same gestures everywhere, turned into changes of `want` ---
  useEffect(() => {
    const el = gl.domElement
    const pointers = new Map()
    const keys = viewInput.keys
    let pinch = 0
    const inside = () => useStore.getState().stage === 'inside'

    const down = (e) => {
      touched.current = true
      pointers.set(e.pointerId, [e.clientX, e.clientY])
      pinch = 0
    }
    const up = (e) => { pointers.delete(e.pointerId); pinch = 0 }
    const move = (e) => {
      const last = pointers.get(e.pointerId)
      if (!last) return
      if (e.pointerType === 'mouse' && !e.buttons) return up(e) // released outside the window
      const share = 1 / pointers.size // two fingers each count for half
      const [dx, dy] = [(e.clientX - last[0]) * share, (e.clientY - last[1]) * share]
      pointers.set(e.pointerId, [e.clientX, e.clientY])
      const v = want.current

      if (pointers.size === 2) {
        const [p, q] = [...pointers.values()]
        const gap = Math.hypot(p[0] - q[0], p[1] - q[1])
        if (pinch) viewInput.zoom += Math.log(gap / pinch)
        pinch = gap
      }
      const moving = pointers.size === 2 || e.buttons === 2 || e.buttons === 4 || e.shiftKey
      if (moving && !inside()) {
        const metres = (0.62 * FRONT.distance * v.zoom) / el.clientHeight // the scene follows the pointer
        v.side -= dx * metres
        v.up += dy * metres
      } else if (pointers.size < 2) {
        const k = inside() ? 0.0034 : 0.005
        v.x += dx * k
        v.y += dy * k
      }
    }
    const wheel = (e) => {
      e.preventDefault() // also stops a trackpad pinch from zooming the whole page
      touched.current = true
      const pixels = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      // a pinch arrives as ctrl + small deltas, a mouse wheel as large ones
      viewInput.zoom -= clamp(pixels, -120, 120) * (e.ctrlKey ? 0.012 : 0.0022)
    }
    const keyDown = (e) => {
      if (!MOVE_KEYS.has(e.code) || e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      touched.current = true
      keys.add(e.code)
    }
    const keyUp = (e) => keys.delete(e.code)
    const letGo = () => { keys.clear(); pointers.clear() }
    const noMenu = (e) => e.preventDefault()

    el.style.touchAction = 'none'
    el.addEventListener('pointerdown', down)
    el.addEventListener('contextmenu', noMenu)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('pointermove', move)
    window.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', letGo)
    return () => {
      letGo()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('contextmenu', noMenu)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', letGo)
      el.style.touchAction = ''
      camera.fov = 38 // the explorer's lens
      camera.updateProjectionMatrix()
    }
  }, [camera, gl])

  // Each room, and each return to the tower, starts from its own view. Picking another floor must not.
  useEffect(() => {
    want.current = level()
    now.current = level()
    feet.current = null
    viewInput.zoom = 0
  }, [stage, stop])

  // the flight to a floor
  useEffect(() => {
    if (stage !== 'entering') return undefined
    const { approach } = getWalk(useStore.getState().pick).stops[0]
    flight.current = { t: 0, from: camera.position.clone(), look: look.current.clone(), approach }
    const { set } = useStore.getState()
    // from a photo there is no 3D flight to show, so go straight behind the veil
    const seconds = TOWER_PHOTO ? VEIL_SECONDS : still.current ? 0.1 : APPROACH_SECONDS
    const timers = [
      setTimeout(() => set({ veil: true }), (seconds - VEIL_SECONDS) * 1000),
      setTimeout(() => set({ stage: 'inside' }), seconds * 1000 + 100),
      setTimeout(() => set({ veil: false }), seconds * 1000 + 900),
    ]
    // leaving early (Escape, or switching to the plans) must cancel the rest of the arrival
    return () => { if (useStore.getState().stage !== 'inside') timers.forEach(clearTimeout) }
  }, [stage, camera])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const [v, n] = [want.current, now.current]
    const aspect = size.width / size.height
    const photo = CLEAN || (stage === 'inside' ? roomPhoto(pick, stop) : TOWER_PHOTO)
    const portrait = photo ? 1 : Math.max(1, 1.25 / aspect)
    let fov = FRONT.fov

    const held = (...codes) => (codes.some((c) => viewInput.keys.has(c)) ? 1 : 0)
    const ahead = held('ArrowUp', 'KeyW') - held('ArrowDown', 'KeyS')
    const turn = held('ArrowRight') - held('ArrowLeft')
    const strafe = held('KeyD') - held('KeyA')
    const closer = held('Equal', 'NumpadAdd') - held('Minus', 'NumpadSubtract')
    if (viewInput.reset) {
      Object.assign(v, level())
      if (feet.current) Object.assign(feet.current, { toX: feet.current.homeX, toZ: feet.current.homeZ })
      viewInput.reset = false
    }
    const zoomed = viewInput.zoom + closer * dt * 1.2
    viewInput.zoom = 0

    if (stage === 'hero') {
      v.x -= (turn + strafe) * dt * TURN_SPEED
      v.y += ahead * dt * 0.7
      v.zoom = clamp(v.zoom * Math.exp(-zoomed), ...ZOOM)
      v.y = clamp(v.y, RISE[0] - FRONT.rise, RISE[1] - FRONT.rise)
      v.side = clamp(v.side, -PAN.side, PAN.side)
      v.up = clamp(v.up, PAN.down, PAN.up)
    } else if (stage === 'inside') {
      v.x -= turn * dt * TURN_SPEED
      v.y = clamp(v.y, -0.9, 0.9)
    }
    if (photo) Object.assign(v, level()) // a photo has one fixed camera
    for (const key of Object.keys(n)) n[key] = photo ? v[key] : damp(n[key], v[key], 9, dt)

    if (stage === 'hero') {
      if (!CLEAN || CLEAN.play) {
        // hurry the opening along once the visitor wants to look around
        const pace = touched.current ? 5 : 1
        opening.current = TOWER_PHOTO ? 1 : Math.min(1, opening.current + (dt * pace) / OPENING_SECONDS)
      }
      const e = smootherstep(opening.current, 0, 1)
      const sway = still.current || photo || touched.current ? 0 : Math.sin(clock.elapsedTime * 0.12) * 0.05
      const mix = (k) => lerp(TOP[k], FRONT[k], e)
      const angle = mix('angle') - n.x + sway
      orbit(camera.position, {
        angle, rise: mix('rise') + n.y * e, distance: mix('distance') * n.zoom * portrait, height: mix('height') + n.up,
      })
      look.current.set(0, mix('height') + n.up, 0)
      a.set(Math.cos(angle) * n.side, 0, -Math.sin(angle) * n.side)
      camera.position.add(a)
      look.current.add(a)
      camera.position.y = Math.max(camera.position.y, 3)
    } else if (stage === 'entering' && flight.current) {
      const f = flight.current
      f.t = Math.min(1, f.t + dt / APPROACH_SECONDS)
      const e = f.t * f.t * (3 - 2 * f.t)
      camera.position.lerpVectors(f.from, a.set(...f.approach.eye), e)
      // swing round the building rather than through it
      const r = Math.hypot(camera.position.x, camera.position.z)
      const clear = lerp(Math.hypot(f.from.x, f.from.z), Math.hypot(a.x, a.z), e)
      if (r > 0.01 && r < clear) {
        camera.position.x *= clear / r
        camera.position.z *= clear / r
      }
      look.current.lerpVectors(f.look, b.set(...f.approach.look), e)
      fov = lerp(FRONT.fov, 50, e)
    } else if (stage === 'inside') {
      const walk = getWalk(pick)
      const { eye, look: at } = walk.stops[stop]
      const spot = (feet.current ??= { x: eye[0], z: eye[2], toX: eye[0], toZ: eye[2], homeX: eye[0], homeZ: eye[2] })
      a.set(...at).sub(b.set(...eye))
      const breathe = still.current || photo || touched.current ? 0 : Math.sin(clock.elapsedTime * 0.25) * 0.025
      const yaw = Math.atan2(a.x, a.z) + n.x + breathe
      const pitch = Math.atan2(a.y, Math.hypot(a.x, a.z)) + n.y

      if (!photo) {
        // scrolling walks forwards and back, like the up and down keys
        const forward = ahead * dt * WALK_SPEED + clamp(zoomed * 4, -1.5, 1.5)
        const sideways = strafe * dt * WALK_SPEED
        const stepX = Math.sin(yaw) * forward - Math.cos(yaw) * sideways
        const stepZ = Math.cos(yaw) * forward + Math.sin(yaw) * sideways
        ;[spot.toX, spot.toZ] = walk.step(spot.toX, spot.toZ, stepX, stepZ)
        spot.x = damp(spot.x, spot.toX, 9, dt)
        spot.z = damp(spot.z, spot.toZ, 9, dt)
      }
      camera.position.set(spot.x, eye[1], spot.z)
      youAreHere.element?.setAttribute('transform', `translate(${spot.x} ${spot.z}) rotate(${(-yaw * 180) / Math.PI})`)
      look.current.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).add(camera.position)
      fov = WALK_FOV * (portrait > 1 ? 1.15 : 1)
    }

    if (photo) fov = matchPhoto(fov, aspect)
    camera.lookAt(look.current)
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  })

  return null
}
