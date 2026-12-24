import { useLayoutEffect, useRef } from 'react'
import { Color, Object3D } from 'three'
import { makeRng } from '../lib/textures.js'
import area from '../data/area.json'

const COUNT = 900

/** Hazy far-off towers so the horizon is not empty. Generic shapes, not real buildings. */
export default function Skyline() {
  const mesh = useRef()
  useLayoutEffect(() => {
    const rng = makeRng(83)
    const o = new Object3D()
    const tint = new Color()
    for (let i = 0; i < COUNT; i++) {
      const cluster = Math.floor(rng() * 11)
      const angle = (cluster / 11) * Math.PI * 2 + (rng() + rng() - 1) * 0.5
      const far = 900 + rng() * 400
      const tall = rng() ** 3
      const h = 10 + rng() * 16 + tall * 78
      o.position.set(area.centre[0] + Math.cos(angle) * far, h / 2 - 1, area.centre[1] + Math.sin(angle) * far)
      o.scale.set(13 + rng() * 20, h, 13 + rng() * 18)
      o.rotation.y = rng() * 3
      o.updateMatrix()
      mesh.current.setMatrixAt(i, o.matrix)
      mesh.current.setColorAt(i, tint.setHSL(0.07 + rng() * 0.04, 0.12, 0.2 + rng() * 0.14))
    }
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.instanceColor.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={mesh} args={[null, null, COUNT]} frustumCulled={false}>
      <boxGeometry />
      <meshStandardMaterial roughness={0.9} />
    </instancedMesh>
  )
}
