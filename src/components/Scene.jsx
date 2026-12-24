import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { ACESFilmicToneMapping, NoToneMapping } from 'three'
import { CLEAN, useStore } from '../store.js'
import Basement from './Basement.jsx'
import CameraRig from './CameraRig.jsx'
import Cars from './Cars.jsx'
import City from './City.jsx'
import DayCycle from './DayCycle.jsx'
import Effects from './Effects.jsx'
import FloorPick from './FloorPick.jsx'
import Labels from './Labels.jsx'
import RoomLabels from './RoomLabels.jsx'
import LaneMarkings from './LaneMarkings.jsx'
import Lighting from './Lighting.jsx'
import ShowcaseRig from './ShowcaseRig.jsx'
import SkyDome from './SkyDome.jsx'
import Skyline from './Skyline.jsx'
import Tower from './Tower.jsx'
import Trees from './Trees.jsx'
import Walkthrough from './Walkthrough.jsx'

/** With post-processing on, tone mapping happens in the composer instead. */
function ToneMappingSwitch({ effects }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    gl.toneMapping = effects ? NoToneMapping : ACESFilmicToneMapping
  }, [gl, effects])
  return null
}

export default function Scene() {
  const showcase = useStore((s) => s.mode === 'showcase')
  const lowPower = useStore((s) => s.lowPower)
  const set = useStore((s) => s.set)
  const optedIn = useStore((s) => s.effects)
  const effects = showcase ? !lowPower : optedIn
  const underground = useStore((s) => s.floor !== null && s.floor < 0)
  return (
    <Canvas
      shadows="percentage"
      dpr={showcase && !lowPower ? [1, 1.5] : 1}
      camera={{ fov: 38, near: 0.3, far: 4000, position: [-140, 170, -30] }}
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
        {showcase && (
          <>
            <Skyline />
            <FloorPick />
            <Walkthrough />
            {/* below about 25 frames a second, drop the effects and the extra resolution */}
            {!CLEAN && <PerformanceMonitor bounds={() => [25, 55]} onDecline={() => set({ lowPower: true })} />}
          </>
        )}
        {!underground && <Labels />}
        <RoomLabels />
      </Suspense>
      {showcase ? <ShowcaseRig /> : <CameraRig />}
      <DayCycle />
      {effects && <Effects />}
    </Canvas>
  )
}
