import { useStore } from '../store.js'
import { getWalk } from '../lib/walkthrough.js'
import { getWalkMaterials } from '../lib/walkMaterials.js'

const NO_SHADOW = new Set(['glow', 'cove', 'pane', 'onyx'])

/** Full-height rooms of the floor being visited, lit by three warm lamps in the current room. */
export default function Walkthrough() {
  const inside = useStore((s) => s.stage === 'inside')
  const pick = useStore((s) => s.pick)
  const stop = useStore((s) => s.stop)
  if (!inside) return null

  const { meshes, stops } = getWalk(pick)
  const materials = getWalkMaterials()
  const { lamps, size, open } = stops[stop]
  return (
    <>
      {meshes.map(({ finish, geometry }) => (
        <mesh key={finish} geometry={geometry} material={materials[finish]} castShadow={!NO_SHADOW.has(finish)} receiveShadow />
      ))}
      {lamps.map((position, i) => (
        <pointLight key={i} position={position} color="#ffc98f" intensity={open ? 5 : 7 + size * 0.9} distance={size + 8} decay={1.7} />
      ))}
    </>
  )
}
