import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { useStore } from '../store.js'
import { buildBasements } from '../lib/basement.js'

/** Parking levels, shown only when one is picked in the floor selector. */
export default function Basement() {
  const floor = useStore((s) => s.floor)
  const floorMode = useStore((s) => s.floorMode)
  const levels = useMemo(buildBasements, [])
  if (floor === null || floor >= 0) return null

  return levels
    .filter((l) => (floorMode === 'only' ? l.floor === floor : l.floor <= floor))
    .map((l) => (
      <mesh key={l.floor} geometry={l.geometry}>
        <meshBasicMaterial vertexColors side={DoubleSide} toneMapped={false} />
      </mesh>
    ))
}
