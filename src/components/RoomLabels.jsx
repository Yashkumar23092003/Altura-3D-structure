import { Html } from '@react-three/drei'
import { useStore } from '../store.js'
import { FLOORS, buildFloorInterior } from '../lib/interior.js'
import { buildBasements } from '../lib/basement.js'

/** Room, lift and stair names on the selected floor, as written on the drawings. */
export default function RoomLabels() {
  const floor = useStore((s) => s.floor)
  const show = useStore((s) => s.roomNames)
  if (floor === null || !show) return null
  const { labels } = floor < 0 ? buildBasements()[-floor - 1] : buildFloorInterior(FLOORS[floor])
  return labels.map(([text, position], i) => (
    <Html key={`${floor}-${i}`} position={position} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div className="room">{text}</div>
    </Html>
  ))
}
