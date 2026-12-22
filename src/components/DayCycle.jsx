import { useFrame } from '@react-three/fiber'
import { useStore } from '../store.js'

const HOURS_PER_SECOND = 0.8 // a full day in 30 s

/** Advances the clock while "Play day" is on. */
export default function DayCycle() {
  useFrame((_, dt) => {
    const { playing, hour } = useStore.getState()
    if (playing) useStore.setState({ hour: (hour + dt * HOURS_PER_SECOND) % 24 })
  })
  return null
}
