import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Vector3 } from 'three'
import { useStore } from '../store.js'
import area from '../data/area.json'
import { FLOORS } from '../lib/interior.js'
import { BASEMENTS } from '../lib/basement.js'

const [CX, CZ] = area.centre
const VIEWS = {
  tower: { pos: [95, 70, 200], target: [-5, 22, 0] },
  area: { pos: [CX + 150, 260, CZ + 300], target: [CX, 5, CZ] },
}
/** Look down at a floor from a high angle so the interior is visible. */
function floorView(index) {
  if (index < 0) {
    const { y } = BASEMENTS[-index - 1]
    return { pos: [24, y + 72, 58], target: [-5, y, 2] }
  }
  const f = FLOORS[index]
  const cx = (f.x[0] + f.x[1]) / 2
  const cz = (f.z[0] + f.z[1]) / 2
  const y = f.y0 + 1
  return { pos: [cx + 45, y + 48, cz + 62], target: [cx, y, cz] }
}
/** Straight down, with the top of the sheet at the top of the screen. */
function planView(index) {
  const { target } = floorView(index)
  const [x, y, z] = target
  return { pos: [x, y + 105, z + 0.5], target }
}
const easeInOut = (t) => t * t * (3 - 2 * t)

/** Orbit controls plus smooth fly-to animations between named viewpoints. */
export default function CameraRig() {
  const { camera, gl, size } = useThree()
  const controls = useRef()
  const tween = useRef(null)
  const viewId = useStore((s) => s.viewRequest.id)
  const autoRotate = useStore((s) => s.autoRotate)

  useEffect(() => {
    const { name, floor } = useStore.getState().viewRequest
    const view = name === 'floor' ? floorView(floor) : name === 'plan' ? planView(floor) : VIEWS[name]
    // zoom out on narrow screens so the whole view still fits
    const k = Math.max(1, 1.2 / (size.width / size.height))
    const target = new Vector3(...view.target)
    const pos = new Vector3(...view.pos).sub(target).multiplyScalar(k).add(target)

    tween.current = {
      t: 0,
      duration: 2.2,
      fromPos: camera.position.clone(),
      fromTarget: controls.current.target.clone(),
      toPos: pos,
      toTarget: target,
    }
    controls.current.enabled = false
  }, [viewId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Touching the view stops a flight at once, and the arrow keys slide the view about.
  useEffect(() => {
    const el = gl.domElement.parentElement // hears the event before OrbitControls does
    const takeOver = () => {
      tween.current = null
      controls.current.enabled = true
    }
    el.addEventListener('pointerdown', takeOver, true)
    el.addEventListener('wheel', takeOver, true)
    controls.current.listenToKeyEvents(window)
    return () => {
      el.removeEventListener('pointerdown', takeOver, true)
      el.removeEventListener('wheel', takeOver, true)
    }
  }, [gl])

  useFrame((_, dt) => {
    const tw = tween.current
    if (!tw) return
    tw.t = Math.min(1, tw.t + dt / tw.duration)
    const e = easeInOut(tw.t)
    camera.position.lerpVectors(tw.fromPos, tw.toPos, e)
    controls.current.target.lerpVectors(tw.fromTarget, tw.toTarget, e)
    if (tw.t >= 1) {
      tween.current = null
      controls.current.enabled = true
    }
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      maxPolarAngle={1.52}
      minDistance={12}
      maxDistance={900}
      zoomToCursor
      keyPanSpeed={28}
      enableDamping
      dampingFactor={0.08}
      autoRotate={autoRotate}
      autoRotateSpeed={0.7}
    />
  )
}
