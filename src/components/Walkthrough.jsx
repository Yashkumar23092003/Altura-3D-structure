import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useStore } from '../store.js'
import { getWalk } from '../lib/walkthrough.js'
import { getWalkMaterials } from '../lib/walkMaterials.js'

const NO_SHADOW = new Set(['glow', 'cove', 'pane', 'onyx'])

/** Full-height rooms of the floor being visited, lit by three warm lamps in the current room. */
export default function Walkthrough() {
  const inside = useStore((s) => s.stage === 'inside')
  const pick = useStore((s) => s.pick)
  const stop = useStore((s) => s.stop)
  const carried = useRef()
  useFrame(({ camera }) => carried.current?.position.copy(camera.position))
  if (!inside) return null

  const { meshes, stops } = getWalk(pick)
  const materials = getWalkMaterials()
  const { lamps, size, open } = stops[stop]
  return (
    <>
      {meshes.map(({ finish, geometry }) => (
        <mesh key={finish} geometry={geometry} material={materials[finish]} castShadow={!NO_SHADOW.has(finish)} receiveShadow />
      ))}
      {/* travels with the visitor, so passages away from the room's lamps are not black */}
      <pointLight ref={carried} color="#ffe2c0" intensity={3} distance={10} decay={1.5} />
      {lamps.map((position, i) => (
        <pointLight key={i} position={position} color="#ffc98f" intensity={open ? 5 : 7 + size * 0.9} distance={size + 8} decay={1.7} />
      ))}
    </>
  )
}
