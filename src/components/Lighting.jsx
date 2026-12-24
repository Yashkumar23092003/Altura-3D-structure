import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Fog } from 'three'
import { shadowBus, skyState, useStore } from '../store.js'
import { sampleTime } from '../lib/timeOfDay.js'

const SUN_DISTANCE = 280
const EVENING_HAZE = new Color('#c59a90')
const EVENING_SKY = new Color('#a89cc0')
const EVENING_GROUND = new Color('#6e5442')
const EVENING_SUN = new Color('#ff9d52')
const SHADOW_REACH = 260 // half-width of the shadowed area in metres

/** Sun/moon, sky fill light, fog and the shadow-map refresh policy. */
export default function Lighting() {
  const { gl, scene } = useThree()
  const sun = useRef()
  const hemi = useRef()
  const fog = useMemo(() => new Fog('#d9e3ea', 650, 2300), [])
  const lastLook = useRef('')
  const reach = useRef(SHADOW_REACH)
  const shadowHour = useRef(NaN)

  useEffect(() => {
    scene.fog = fog
    gl.shadowMap.autoUpdate = false // we refresh it ourselves, see below
    return () => {
      scene.fog = null
      gl.shadowMap.autoUpdate = true
    }
  }, [gl, scene, fog])

  useFrame(() => {
    const { hour, mode, stage } = useStore.getState()
    const showcase = mode === 'showcase'
    const inside = showcase && stage === 'inside'
    const look = `${hour}|${mode}|${inside}`
    if (look !== lastLook.current) {
      lastLook.current = look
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

      fog.color.copy(showcase ? EVENING_HAZE : t.fog)
      scene.environmentIntensity = t.envIntensity * (inside ? 0.8 : showcase ? 0.75 : 1)
      if (showcase) {
        hemi.current.color.copy(EVENING_SKY)
        hemi.current.groundColor.copy(EVENING_GROUND)
        hemi.current.intensity = inside ? 0.4 : 0.62
        sun.current.color.copy(EVENING_SUN)
        sun.current.intensity = inside ? 2.6 : 2.1
      }
      // the showcase wants evening haze and lights that come on before dark
      fog.near = showcase ? 180 : 650
      fog.far = showcase ? 1250 : 2300
      skyState.night = t.night
      skyState.golden = t.golden
      skyState.lamps = showcase ? Math.max(t.night, t.golden * 0.85) : t.night

      // indoors, spend the whole shadow map on the tower so window light is crisp
      const wanted = inside ? 45 : SHADOW_REACH
      if (wanted !== reach.current) {
        reach.current = wanted
        const cam = sun.current.shadow.camera
        cam.left = cam.bottom = -wanted
        cam.right = cam.top = wanted
        cam.updateProjectionMatrix()
        shadowBus.dirty = true
      }
      // while the day plays, redraw shadows only every few sim-minutes
      if (!(Math.abs(hour - shadowHour.current) < 0.12)) {
        shadowHour.current = hour
        shadowBus.dirty = true
      }
    }

    // Shadow map is the most expensive pass: redraw it only when something moved.
    if (shadowBus.dirty) {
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
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-4e-4}
        shadow-normalBias={0.35}
        shadow-camera-left={-SHADOW_REACH}
        shadow-camera-right={SHADOW_REACH}
        shadow-camera-top={SHADOW_REACH}
        shadow-camera-bottom={-SHADOW_REACH}
        shadow-camera-near={20}
        shadow-camera-far={700}
      />
    </>
  )
}
