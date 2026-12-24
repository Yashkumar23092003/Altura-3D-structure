import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { skyState } from '../store.js'
import { getMaterials, windowGlow } from '../lib/materials.js'
import { boxProjectUV } from '../lib/boxUV.js'
import area from '../data/area.json'

const URL = `${import.meta.env.BASE_URL}models/context.glb`
const BUILDING = /^b(known|assumed)(\d)/

/** The OSM-derived surroundings: buildings, roads, flyover, metro, green space. */
export default function City() {
  const gltf = useGLTF(URL)

  const root = useMemo(() => {
    const clone = gltf.scene.clone(true)
    const { context } = getMaterials()

    clone.traverse((mesh) => {
      if (!mesh.isMesh) return
      const part = (mesh.name || mesh.parent.name).split('__')[1] ?? ''
      const building = part.match(BUILDING)

      if (building) {
        // wall texture tiles at ~3 m, roofs get the gravel texture
        mesh.geometry = boxProjectUV(mesh, 3.2, 3.1, 8)
        mesh.material = [context.buildings[+building[2]], context.roof]
      } else {
        const kind = part.replace(/_\d+$/, '')
        const surface = context.surfaces[kind]
        if (!surface) return
        mesh.geometry = boxProjectUV(mesh, 4, 4, kind === 'ground' || kind === 'plot' ? 7 : 5)
        mesh.material = [surface, surface]
      }
      mesh.castShadow = true
      mesh.receiveShadow = true
    })
    return clone
  }, [gltf])

  useFrame(() => { windowGlow.value = skyState.lamps * 0.9 })

  const [cx, cz] = area.centre
  return (
    <>
      <primitive object={root} />
      {/* endless ground beyond the modelled area */}
      <mesh rotation-x={-Math.PI / 2} position={[cx, -0.05, cz]} receiveShadow material={getMaterials().outerGround}>
        <ringGeometry args={[379, 2600, 96]} />
      </mesh>
    </>
  )
}

useGLTF.preload(URL)
