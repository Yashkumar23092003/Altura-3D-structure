import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, DoubleSide, MeshStandardMaterial, Object3D, PlaneGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import deco from '../data/deco.json'
import { useStore } from '../store.js'
import { SEASONS } from '../lib/themes.js'
import { leafTexture, makeRng } from '../lib/textures.js'

// Each tree is one trunk plus three leaf blobs: [offsetX, offsetY, offsetZ, size]
const PUFFS = [
  [0, 3.7, 0, 2.1],
  [0.9, 3.1, 0.5, 1.3],
  [-0.8, 4.4, -0.4, 1.25],
]
const TREES = deco.trees // [x, z, scale]
const FADE_SECONDS = 1.2
const CARDS = 26 // leaf cards per blob

/** One leaf blob: a shell of small leaf cards whose normals point outwards, so it shades softly. */
function makeCanopyGeometry() {
  const rng = makeRng(37)
  const cards = []
  for (let i = 0; i < CARDS; i++) {
    const y = 1 - (2 * (i + 0.5)) / CARDS
    const a = i * 2.39996
    const ring = Math.sqrt(1 - y * y)
    const out = new Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring)
    const size = 0.75 + rng() * 0.4
    const g = new PlaneGeometry(size, size)
    g.rotateX((rng() - 0.5) * 2.4).rotateY(rng() * Math.PI * 2)
    g.translate(out.x * 0.74, out.y * 0.74, out.z * 0.74)
    for (let v = 0; v < 4; v++) g.attributes.normal.setXYZ(v, out.x, out.y * 0.8 + 0.2, out.z)
    cards.push(g)
  }
  return mergeGeometries(cards)
}

/** Leaf material with a gentle wind sway done on the GPU. */
function makeLeafMaterial() {
  const uniforms = { uTime: { value: 0 } }
  const material = new MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.4, side: DoubleSide, roughness: 1 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime
    // both faces of a card share the blob's outward normal, otherwise half of them go black
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\nnormal = normalize(vNormal);',
    )
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 tree = instanceMatrix[3].xyz;
        float h = position.y + 1.0;
        transformed.x += sin(uTime * 1.3 + tree.x * 0.35 + tree.z * 0.27) * 0.07 * h;
        transformed.z += cos(uTime * 1.1 + tree.z * 0.31) * 0.06 * h;`,
      )
  }
  return { material, uniforms }
}

const dummy = new Object3D()

export default function Trees() {
  const season = useStore((s) => s.season)
  const trunk = useRef()
  const puffs = [useRef(), useRef(), useRef()]
  const canopy = useMemo(makeCanopyGeometry, [])
  const leaf = useMemo(makeLeafMaterial, [])

  // colours: `current` eases toward `target` whenever the season changes
  const colors = useMemo(() => {
    const n = TREES.length * 3
    return { current: new Float32Array(n), target: new Float32Array(n), fade: 0, ready: false }
  }, [])

  useLayoutEffect(() => {
    // static transforms, written once
    TREES.forEach(([x, z, s], i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(x, 1.3 * s, z)
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      trunk.current.setMatrixAt(i, dummy.matrix)

      PUFFS.forEach(([ox, oy, oz, size], p) => {
        dummy.position.set(x + ox * s, oy * s, z + oz * s)
        dummy.scale.set(size * s, size * s * 0.82, size * s)
        dummy.rotation.y = i
        dummy.updateMatrix()
        puffs[p].current.setMatrixAt(i, dummy.matrix)
      })
    })
    ;[trunk, ...puffs].forEach((r) => (r.current.instanceMatrix.needsUpdate = true))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const palette = SEASONS[season].leaves.map((c) => new Color(c))
    TREES.forEach((_, i) => palette[i % palette.length].toArray(colors.target, i * 3))
    if (!colors.ready) {
      colors.current.set(colors.target)
      colors.ready = true
      puffs.forEach((r) => TREES.forEach((_, i) => r.current.setColorAt(i, palette[i % palette.length])))
    }
    colors.fade = FADE_SECONDS
  }, [season]) // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(({ clock }, dt) => {
    leaf.uniforms.uTime.value = clock.elapsedTime
    if (colors.fade <= 0) return
    colors.fade -= dt
    const k = 1 - Math.exp(-dt * 5)
    const { current, target } = colors
    for (let i = 0; i < current.length; i++) current[i] += (target[i] - current[i]) * k
    puffs.forEach((r) => {
      r.current.instanceColor.array.set(current)
      r.current.instanceColor.needsUpdate = true
    })
  })

  return (
    <group>
      <instancedMesh ref={trunk} args={[null, null, TREES.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.26, 2.6, 6]} />
        <meshStandardMaterial color="#6b4f36" />
      </instancedMesh>
      {puffs.map((ref, i) => (
        <instancedMesh key={i} ref={ref} args={[canopy, leaf.material, TREES.length]} castShadow receiveShadow />
      ))}
    </group>
  )
}
