import { DoubleSide, MeshStandardMaterial } from 'three'
import { makeRng, noiseTexture, windowTexture } from './textures.js'

const make = (opts) =>
  new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide, flatShading: true, envMapIntensity: 0.6, ...opts })

/** 0-1, how brightly the neighbours' windows are lit. Written once per frame by City. */
export const windowGlow = { value: 0 }

/** Lights a random third of the windows; each repeat of the wall texture is one window. */
function lightWindows(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = windowGlow
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;')
      .replace(
        '#include <emissivemap_fragment>',
        `vec2 cell = floor(vMapUv);
        vec2 at = fract(vMapUv);
        float pane = step(0.21, at.x) * step(at.x, 0.79) * step(0.29, at.y) * step(at.y, 0.73);
        float r = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.55);
        totalEmissiveRadiance += vec3(1.0, 0.62, 0.3) * pane * step(0.66, r) * (0.4 + r * 0.6) * uGlow;`,
      )
  }
  return material
}

let cache

/** All shared materials, created once (browser only because of canvas textures). */
export function getMaterials() {
  if (cache) return cache
  const rng = makeRng(11)
  const win = windowTexture()

  const roadMat = make({ color: '#ffffff', map: noiseTexture(rng, '#55575b', 0.2, 2), roughness: 0.95 })
  const concrete = make({ color: '#c9c5bd', map: noiseTexture(rng, '#eeeeee', 0.14, 2) })

  const tower = {
    wall: make({ color: '#efebe3' }),
    band: make({ color: '#f4f2ec', roughness: 0.55 }),
    frame: make({ color: '#3b3f45', metalness: 0.7, roughness: 0.35 }),
    fins: make({ color: '#8c6a45', metalness: 0.55, roughness: 0.45 }),
    // glass is cloned per floor so each floor can light up on its own
    glass: make({
      color: '#5f87a6', metalness: 0.55, roughness: 0.08, transparent: true, opacity: 0.38,
      depthWrite: false, envMapIntensity: 1.3, emissive: '#ffcf8a', emissiveIntensity: 0,
    }),
  }

  const context = {
    buildings: ['#e9dcc0', '#d9b9a4', '#cfcfc8', '#e3c99a', '#c6d0d4', '#efe9dc'].map((color) =>
      lightWindows(make({ color, map: win })),
    ),
    roof: make({ color: '#a8a096', map: noiseTexture(rng, '#dddddd', 0.25, 3) }),
    surfaces: {
      ground: make({ color: '#ffffff', map: noiseTexture(rng, '#b3ac9b', 0.22, 4) }),
      plot: make({ color: '#ffffff', map: noiseTexture(rng, '#c4bdb0', 0.18, 3) }),
      green: make({ color: '#ffffff', map: noiseTexture(rng, '#678a45', 0.22, 3), roughness: 1 }),
      road: roadMat,
      flyover: roadMat,
      pier: concrete,
      metro: concrete,
      wall: concrete,
    },
  }

  cache = { tower, context, outerGround: make({ color: '#a7a292', roughness: 1 }) }
  return cache
}
