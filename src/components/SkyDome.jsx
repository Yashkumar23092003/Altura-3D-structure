import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, MathUtils, PMREMGenerator, Points, PointsMaterial, Scene } from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import { skyState, useStore } from '../store.js'
import { makeRng } from '../lib/textures.js'
import { sampleTime } from '../lib/timeOfDay.js'

function makeSky() {
  const sky = new Sky()
  sky.scale.setScalar(450000)
  // the stock sky shader is very bright; halve it so it matches the lit scene
  sky.material.uniforms.uEvening = { value: 0 }
  sky.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uEvening;\nvoid main() {')
      .replace(
        'gl_FragColor = vec4( texColor, 1.0 );',
        `// showcase evening: peach horizon, warmer towards the sun, clear blue overhead
        float up = max( direction.y, 0.0 );
        float sunward = pow( 0.5 + 0.5 * dot( normalize( direction.xz ), normalize( vSunDirection.xz ) ), 2.0 );
        vec3 low = mix( vec3( 0.80, 0.44, 0.33 ), vec3( 1.5, 0.76, 0.30 ), sunward );
        vec3 mid = mix( vec3( 0.36, 0.33, 0.46 ), vec3( 0.78, 0.55, 0.42 ), sunward );
        vec3 evening = mix( low, mid, smoothstep( 0.0, 0.16, up ) );
        evening = mix( evening, vec3( 0.045, 0.12, 0.30 ), smoothstep( 0.06, 0.5, up ) );
        evening += texColor * 0.12;
        gl_FragColor = vec4( mix( texColor * 0.4, evening, uEvening ), 1.0 );`,
      )
  }
  return sky
}

function setSky(sky, t, evening) {
  const u = sky.material.uniforms
  u.sunPosition.value.copy(t.sunDir)
  u.uEvening.value = evening
  u.turbidity.value = MathUtils.lerp(4, 10, t.golden)
  u.rayleigh.value = MathUtils.lerp(1.2, 2.6, t.golden)
  u.mieCoefficient.value = MathUtils.lerp(0.004, 0.012, t.golden)
  u.mieDirectionalG.value = 0.82
}

function makeStars() {
  const rng = makeRng(7)
  const n = 1800
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const theta = rng() * Math.PI * 2
    const y = 0.05 + rng() * 0.95 // upper hemisphere only
    const r = Math.sqrt(1 - y * y)
    pos.set([Math.cos(theta) * r * 2500, y * 2500, Math.sin(theta) * r * 2500], i * 3)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  const mat = new PointsMaterial({
    size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false,
  })
  const stars = new Points(geo, mat)
  stars.frustumCulled = false
  return stars
}

/**
 * Procedural sky that follows the clock. The same sky is also baked into a
 * reflection map (scene.environment) so glass and metal mirror the real sky.
 */
export default function SkyDome() {
  const { gl, scene } = useThree()
  const sky = useMemo(makeSky, [])
  const stars = useMemo(makeStars, [])
  const envSky = useMemo(makeSky, [])
  const envScene = useMemo(() => new Scene().add(envSky), [envSky])
  const pmrem = useMemo(() => new PMREMGenerator(gl), [gl])
  const envTarget = useRef(null)
  const lastHour = useRef(NaN)
  const lastMode = useRef('')

  useEffect(
    () => () => {
      envTarget.current?.dispose()
      pmrem.dispose()
      scene.environment = null
    },
    [pmrem, scene],
  )

  useFrame(() => {
    const { hour, mode } = useStore.getState()
    stars.material.opacity = Math.min(1, skyState.night * 1.1)
    if (mode === lastMode.current && Math.abs(hour - lastHour.current) < 0.25) return // the reflection bake is costly
    lastHour.current = hour
    lastMode.current = mode

    const t = sampleTime(hour)
    const evening = mode === 'showcase' ? 1 : 0
    setSky(sky, t, evening)
    setSky(envSky, t, evening)
    const next = pmrem.fromScene(envScene, 0, 0.1, 1000)
    envTarget.current?.dispose()
    envTarget.current = next
    scene.environment = next.texture
  })

  return (
    <>
      <primitive object={sky} />
      <primitive object={stars} />
    </>
  )
}
