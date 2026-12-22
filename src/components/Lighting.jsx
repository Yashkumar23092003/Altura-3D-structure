import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Fog } from 'three'
import { shadowBus, skyState, useStore } from '../store.js'
import { sampleTime } from '../lib/timeOfDay.js'

const SUN_DISTANCE = 280

/** Sun/moon, sky fill light, fog and the shadow-map refresh policy. */
export default function Lighting() {
  const { gl, scene } = useThree()
  const sun = useRef()
  const hemi = useRef()
  const fog = useMemo(() => new Fog('#d9e3ea', 650, 2300), [])
  const lastHour = useRef(NaN)
  const frame = useRef(0)

  useEffect(() => {
    scene.fog = fog
    gl.shadowMap.autoUpdate = false // we refresh it ourselves, see below
    return () => {
      scene.fog = null
      gl.shadowMap.autoUpdate = true
    }
  }, [gl, scene, fog])

  useFrame(() => {
    const { hour } = useStore.getState()
    if (hour !== lastHour.current) {
      lastHour.current = hour
      const t = sampleTime(hour)

      // keep the light off the horizon so shadows stay inside the shadow camera
      const dir = t.lightDir.clone()
      dir.y = Math.max(dir.y, 0.14)
      sun.current.position.copy(dir.normalize().multiplyScalar(SUN_DISTANCE))
      sun.current.color.copy(t.lightColor)
      sun.current.intensity = t.lightIntensity

      hemi.current.color.copy(t.hemiSky)
      hemi.current.groundColor.copy(t.hemiGround)
      hemi.current.intensity = t.hemiIntensity

      fog.color.copy(t.fog)
      scene.environmentIntensity = t.envIntensity
      skyState.night = t.night
      skyState.golden = t.golden
      shadowBus.dirty = true
    }

    // Shadow map is the most expensive pass: redraw it only when something moved.
    frame.current++
    if (shadowBus.dirty || (shadowBus.animating > 0 && frame.current % 3 === 0)) {
      gl.shadowMap.needsUpdate = true
      shadowBus.dirty = false
    }
  })

  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-4e-4}
        shadow-normalBias={0.35}
        shadow-camera-left={-260}
        shadow-camera-right={260}
        shadow-camera-top={260}
        shadow-camera-bottom={-260}
        shadow-camera-near={20}
        shadow-camera-far={700}
      />
    </>
  )
}
