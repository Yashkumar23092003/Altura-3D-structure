import { Html } from '@react-three/drei'
import { useStore } from '../store.js'
import area from '../data/area.json'

/** Street / landmark name tags (toggled from the panel). */
export default function Labels() {
  const visible = useStore((s) => s.labels)
  if (!visible) return null
  return (
    <>
      {area.labels.map(([text, position]) => (
        <Html key={text} position={position} center zIndexRange={[10, 0]}>
          <div className="place">{text}</div>
        </Html>
      ))}
    </>
  )
}
