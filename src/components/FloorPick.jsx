import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BackSide, EdgesGeometry, ExtrudeGeometry, Shape, Vector3 } from 'three'
import { CLEAN, useStore } from '../store.js'
import { FLOORS } from '../lib/interior.js'
import { outlineOf } from '../data/tour.js'

const GROW = 1.012 // just outside the glass
const corner = new Vector3()
const flat = []

/** The floor number beside the tower is plain HTML in ShowcaseUi; this keeps it next to its floor. */
export const floorTag = { element: null, outline: null }

/** One quad per facade panel; overlapping quads read as a single lit floor. */
function bands(points) {
  const n = points.length / 2
  let d = ''
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const quad = [points[i], points[j], points[n + j], points[n + i]]
    // only panels that face the camera
    const area = quad.reduce((sum, [x, y], k) => sum + x * quad[(k + 1) % 4][1] - quad[(k + 1) % 4][0] * y, 0)
    if (area > 0) d += `M${quad.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}Z`
  }
  return d
}

function ring({ floor, y0, top }) {
  const shape = new Shape()
  outlineOf(floor).forEach(([x, z], i) => shape[i ? 'lineTo' : 'moveTo'](x * GROW, -z * GROW))
  const g = new ExtrudeGeometry(shape, { depth: top - y0 + 0.2, bevelEnabled: false })
  return g.rotateX(-Math.PI / 2).translate(0, y0 - 0.1, 0)
}

/** Point at a floor to outline it, click to select it, double-click (or press Enter) to go in. */
export default function FloorPick() {
  const pick = useStore((s) => s.pick)
  const hover = useStore((s) => s.hover)
  const stage = useStore((s) => s.stage)
  const set = useStore((s) => s.set)
  const enter = useStore((s) => s.enter)
  const rings = useMemo(() => FLOORS.map(ring), [])
  const glow = useRef()

  const edges = useMemo(() => rings.map((g) => new EdgesGeometry(g, 30)), [rings])

  useFrame(({ clock, camera, size }) => {
    if (floorTag.outline) {
      // over a photo the glow is drawn in the page, so trace the floor's silhouette there
      const { y0, top } = FLOORS[hover ?? pick]
      flat.length = 0
      for (const y of [y0, top]) for (const [x, z] of outlineOf(hover ?? pick)) {
        corner.set(x * GROW, y, z * GROW).project(camera)
        flat.push([((corner.x + 1) / 2) * size.width, ((1 - corner.y) / 2) * size.height])
      }
      floorTag.outline.setAttribute('d', bands(flat))
    }
    if (floorTag.element) {
      // the corner that is furthest left on screen, wherever the camera is
      const tagged = hover ?? pick
      const { y0, top } = FLOORS[tagged]
      let left = null
      for (const [x, z] of outlineOf(tagged)) {
        corner.set(x, (y0 + top) / 2, z).project(camera)
        if (!left || corner.x < left[0]) left = [corner.x, corner.y]
      }
      floorTag.element.style.transform = `translate(${((left[0] + 1) / 2) * size.width}px, ${((1 - left[1]) / 2) * size.height}px)`
    }
    if (glow.current) glow.current.opacity = 0.42 + 0.08 * Math.sin(clock.elapsedTime * 2.2)
  })

  if (stage !== 'hero' || CLEAN) return null
  return (
    <>
      {FLOORS.map((f, i) => (
        <mesh
          key={f.floor}
          geometry={rings[i]}
          visible={false} // still found by the pointer
          onPointerMove={(e) => { e.stopPropagation(); if (!e.buttons && e.pointerType !== 'touch' && hover !== f.floor) set({ hover: f.floor }) }}
          onPointerOver={() => { document.body.style.cursor = 'pointer' }}
          onPointerOut={() => {
            document.body.style.cursor = ''
            if (useStore.getState().hover === f.floor) set({ hover: null })
          }}
          onClick={(e) => {
            e.stopPropagation()
            if (e.delta > 6) return // that was a drag
            set({ pick: f.floor })
          }}
          onDoubleClick={(e) => { e.stopPropagation(); set({ pick: f.floor }); enter() }}
        />
      ))}
      {hover !== null && hover !== pick && (
        <lineSegments geometry={edges[hover]} renderOrder={6}>
          <lineBasicMaterial color="#ffe3b5" transparent opacity={0.6} toneMapped={false} fog={false} />
        </lineSegments>
      )}
      <mesh geometry={rings[pick]} renderOrder={5}>
        <meshBasicMaterial ref={glow} color="#ffd9a0" transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
      <mesh geometry={rings[pick]} scale={[1.012, 1, 1.012]} renderOrder={4}>
        <meshBasicMaterial color="#ffcf8f" side={BackSide} transparent opacity={0.35} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
      <lineSegments geometry={edges[pick]} renderOrder={6}>
        <lineBasicMaterial color="#ffe3b5" transparent opacity={0.9} toneMapped={false} fog={false} />
      </lineSegments>
    </>
  )
}
