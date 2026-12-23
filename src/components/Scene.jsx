import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ACESFilmicToneMapping, NoToneMapping } from 'three'
import { useStore } from '../store.js'
import Basement from './Basement.jsx'
import CameraRig from './CameraRig.jsx'
import Cars from './Cars.jsx'
import City from './City.jsx'
import DayCycle from './DayCycle.jsx'
import Effects from './Effects.jsx'
import Labels from './Labels.jsx'
import LaneMarkings from './LaneMarkings.jsx'
import Lighting from './Lighting.jsx'
import SkyDome from './SkyDome.jsx'
import Tower from './Tower.jsx'
import Trees from './Trees.jsx'

/** With post-processing on, tone mapping happens in the composer instead. */
function ToneMappingSwitch({ effects }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    gl.toneMapping = effects ? NoToneMapping : ACESFilmicToneMapping
  }, [gl, effects])
  return null
}

export default function Scene() {
  const effects = useStore((s) => s.effects)
  const underground = useStore((s) => s.floor !== null && s.floor < 0)
  return (
    <Canvas
      shadows="percentage"
      dpr={1}
      camera={{ fov: 38, near: 1, far: 4000 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <ToneMappingSwitch effects={effects} />
      <Suspense fallback={null}>
        <SkyDome />
        <Lighting />
        {/* the surroundings are hidden to look into the basements */}
        <group visible={!underground}>
          <City />
          <Trees />
          <Cars />
          <LaneMarkings />
        </group>
        <Tower />
        <Basement />
        {!underground && <Labels />}
      </Suspense>
      <CameraRig />
      <DayCycle />
      {effects && <Effects />}
    </Canvas>
  )
}
