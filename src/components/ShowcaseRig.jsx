import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { CLEAN, useStore } from '../store.js'
import { TOWER_PHOTO, matchPhoto, roomPhoto } from '../lib/photos.js'
import { getWalk } from '../lib/walkthrough.js'

const { clamp, damp, lerp, smootherstep } = MathUtils

/** The tower from the front. Angles are radians round from south (+z) and up from the horizon. */
const FRONT = { angle: -0.72, rise: 0.12, distance: 168, height: 21, fov: 34 }
const TOP = { angle: -0.95, rise: 0.82, distance: 175, height: 24 }
const OPENING_SECONDS = 7
const APPROACH_SECONDS = 2.6
const WALK_FOV = 64
const VEIL_SECONDS = 0.55 // matches .veil in styles.css

const a = new Vector3()
const b = new Vector3()

function orbit(out, { angle, rise, distance, height }) {
  const flat = Math.cos(rise) * distance
  return out.set(Math.sin(angle) * flat, height + Math.sin(rise) * distance, Math.cos(angle) * flat)
}

/** Opening flight, drag-to-turn view of the tower, the flight to a floor, and looking around rooms. */
export default function ShowcaseRig() {
  const { camera, gl, size } = useThree()
  const stage = useStore((s) => s.stage)
  const pick = useStore((s) => s.pick)
  const stop = useStore((s) => s.stop)
  const still = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(CLEAN))
  const opening = useRef(CLEAN ? CLEAN.at : still.current ? 1 : 0) // 0 above the roof, 1 at the front
  const drag = useRef({ x: 0, y: 0, zoom: 1 })
  const eased = useRef({ x: 0, y: 0, zoom: 1 })
  const flight = useRef(null)
  const look = useRef(new Vector3())

  // drag to turn, wheel to come closer
  useEffect(() => {
    const el = gl.domElement
    let last = null
    const down = (e) => { last = [e.clientX, e.clientY] }
    const up = () => { last = null }
    const move = (e) => {
      if (!last) return
      const k = useStore.getState().stage === 'inside' ? 0.0032 : 0.0045
      drag.current.x += (e.clientX - last[0]) * k
      drag.current.y += (e.clientY - last[1]) * k
      last = [e.clientX, e.clientY]
    }
    const wheel = (e) => {
      e.preventDefault()
      drag.current.zoom = clamp(drag.current.zoom * Math.exp(e.deltaY * 0.0008), 0.62, 1.5)
    }
    el.style.touchAction = 'none'
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('pointermove', move)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('pointermove', move)
      el.removeEventListener('wheel', wheel)
      el.style.touchAction = ''
      camera.fov = 38 // the explorer's lens
      camera.updateProjectionMatrix()
    }
  }, [camera, gl])

  // each stage and room starts from a level gaze
  useEffect(() => {
    drag.current = { x: 0, y: 0, zoom: 1 }
    eased.current = { x: 0, y: 0, zoom: 1 }
    if (stage !== 'entering') return undefined
    const { approach } = getWalk(pick).stops[0]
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
  }, [stage, pick, stop, camera])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const [want, now] = [drag.current, eased.current]
    for (const key of ['x', 'y', 'zoom']) now[key] = damp(now[key], want[key], 7, dt)
    const aspect = size.width / size.height
    const photo = CLEAN || (stage === 'inside' ? roomPhoto(pick, stop) : TOWER_PHOTO)
    if (photo) Object.assign(now, { x: 0, y: 0, zoom: 1 }) // a photo has one fixed camera
    const portrait = photo ? 1 : Math.max(1, 1.25 / aspect)
    let fov = FRONT.fov

    if (stage === 'hero') {
      want.y = clamp(want.y, -0.12, 0.75)
      if (!CLEAN || CLEAN.play) opening.current = TOWER_PHOTO ? 1 : Math.min(1, opening.current + dt / OPENING_SECONDS)
      const e = smootherstep(opening.current, 0, 1)
      const sway = still.current || photo ? 0 : Math.sin(clock.elapsedTime * 0.12) * 0.05
      const mix = (k) => lerp(TOP[k], FRONT[k], e)
      orbit(camera.position, {
        angle: mix('angle') - now.x + sway, rise: mix('rise') + now.y, distance: mix('distance') * now.zoom * portrait, height: mix('height'),
      })
      look.current.set(0, mix('height'), 0)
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
      const { eye, look: at } = getWalk(pick).stops[stop]
      want.y = clamp(want.y, -0.6, 0.6)
      const breathe = still.current || photo ? 0 : Math.sin(clock.elapsedTime * 0.25) * 0.025
      camera.position.set(...eye)
      a.set(...at).sub(camera.position)
      const yaw = Math.atan2(a.x, a.z) + now.x + breathe
      const pitch = Math.atan2(a.y, Math.hypot(a.x, a.z)) + now.y
      look.current.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).add(camera.position)
      fov = WALK_FOV * clamp(now.zoom, 0.65, 1.15) * (portrait > 1 ? 1.15 : 1)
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
