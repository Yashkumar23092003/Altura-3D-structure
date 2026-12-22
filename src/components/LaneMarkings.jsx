import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Object3D } from 'three'
import deco from '../data/deco.json'
import { skyState } from '../store.js'

const DASHES = deco.dashes // [x, y, z, rotation]
const base = new Color(0xd9d9d2)

/** Painted centre-line dashes; they dim a little at night. */
export default function LaneMarkings() {
  const mesh = useRef()
  const last = useRef(-1)

  useLayoutEffect(() => {
    const o = new Object3D()
    DASHES.forEach(([x, y, z, rot], i) => {
      o.position.set(x, y, z)
      o.rotation.y = rot
      o.updateMatrix()
      mesh.current.setMatrixAt(i, o.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [])

  useFrame(() => {
    if (skyState.night === last.current) return
    last.current = skyState.night
    mesh.current.material.color.copy(base).multiplyScalar(1 - 0.65 * skyState.night)
  })

  return (
    <instancedMesh ref={mesh} args={[null, null, DASHES.length]}>
      <boxGeometry args={[0.18, 0.01, 3]} />
      <meshBasicMaterial color={base} />
    </instancedMesh>
  )
}
