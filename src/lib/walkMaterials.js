import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { canvasTexture, leafTexture, makeRng } from './textures.js'

/** Wandering veins, used for floors, table tops and the backlit panel. */
function veins(base, blotches, vein, count, seed, metres) {
  const rng = makeRng(seed)
  const tex = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) {
      const [x, y, r] = [rng() * w, rng() * h, 60 + rng() * 200]
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r)
        g.addColorStop(0, blotches[i % blotches.length])
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }
    }
    for (let i = 0; i < count; i++) {
      let [x, y, a] = [rng() * w, rng() * h, rng() * 6.283]
      ctx.strokeStyle = vein
      ctx.globalAlpha = 0.15 + rng() * 0.5
      ctx.lineWidth = 0.6 + rng() * 2.6
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let s = 0; s < 40; s++) {
        a += (rng() - 0.5) * 0.9
        x += Math.cos(a) * 16
        y += Math.sin(a) * 16
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  })
  tex.repeat.set(1 / metres, 1 / metres)
  return tex
}

/** Vertical walnut boards. */
function walnut() {
  const rng = makeRng(61)
  const tex = canvasTexture(1024, 1024, (ctx, w, h) => {
    const boards = 8
    for (let b = 0; b < boards; b++) {
      const x0 = (b * w) / boards
      const l = 25 + rng() * 9
      ctx.fillStyle = `hsl(${20 + rng() * 6} 46% ${l}%)`
      ctx.fillRect(x0, 0, w / boards, h)
      for (let i = 0; i < 70; i++) {
        const x = x0 + (rng() * w) / boards
        ctx.fillStyle = `rgba(${rng() < 0.6 ? '20,8,2' : '190,120,70'},${0.05 + rng() * 0.14})`
        ctx.fillRect(x, 0, 0.6 + rng() * 2.4, h)
      }
      ctx.fillStyle = 'rgba(0,0,0,.55)'
      ctx.fillRect(x0, 0, 2.5, h)
    }
  })
  tex.repeat.set(1 / 1.6, 1 / 1.6)
  return tex
}

function weave(color, metres) {
  const rng = makeRng(77)
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = `rgba(${rng() < 0.5 ? '0,0,0' : '255,255,255'},${rng() * 0.13})`
      ctx.fillRect(x, y, (x + y) % 8 ? 4 : 2, (x + y) % 8 ? 2 : 4)
    }
  })
  tex.repeat.set(1 / metres, 1 / metres)
  return tex
}

const std = (o) => new MeshStandardMaterial({ roughness: 0.8, envMapIntensity: 0.35, ...o })
const glow = (color, k) => {
  const m = new MeshBasicMaterial({ color, toneMapped: false, side: DoubleSide })
  m.color.multiplyScalar(k)
  return m
}

let cache
/** Finishes for the walk-in rooms, created on first entry. All of them are assumed, not specified. */
export function getWalkMaterials() {
  if (cache) return cache
  const onyx = veins('#e8a948', ['rgba(255,226,150,.5)', 'rgba(176,84,20,.42)', 'rgba(255,196,92,.4)'], '#7a3208', 70, 5, 2.6)
  cache = {
    stone: std({ map: veins('#d9cdbb', ['rgba(255,250,240,.3)', 'rgba(170,146,118,.22)'], '#94775a', 34, 9, 3.2), roughness: 0.36, envMapIntensity: 0.5 }),
    timber: std({ map: walnut(), roughness: 0.42 }),
    plaster: std({ color: '#efe6d8', roughness: 0.95, side: DoubleSide }),
    fabric: std({ map: weave('#e6d8c3', 0.5), roughness: 1 }),
    linen: std({ map: weave('#f3ece0', 0.5), roughness: 1, side: DoubleSide }),
    accent: std({ map: weave('#a4532f', 0.5), roughness: 0.95 }),
    velvet: std({ map: weave('#7d2230', 0.4), roughness: 0.85 }),
    leather: std({ color: '#4a2c1c', roughness: 0.5 }),
    carpet: std({ map: weave('#b89f82', 0.7), roughness: 1 }),
    bronze: std({ color: '#b5783f', metalness: 0.9, roughness: 0.28, envMapIntensity: 0.9 }),
    steel: std({ color: '#c3c8ce', metalness: 0.85, roughness: 0.32, envMapIntensity: 1.1 }),
    dark: std({ color: '#1b1613', roughness: 0.45, side: DoubleSide }),
    soil: std({ color: '#2a1d14', roughness: 1 }),
    leaf: std({ map: leafTexture(), alphaTest: 0.45, side: DoubleSide, color: '#7f9a5c', roughness: 0.8 }),
    pane: std({ color: '#cfe0e6', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false, side: DoubleSide }),
    onyx: std({ map: onyx, emissiveMap: onyx, emissive: '#ffc070', emissiveIntensity: 1.15, roughness: 0.7 }),
    screen: std({ color: '#0d1014', emissive: '#c9b392', emissiveIntensity: 0.5 }),
    glow: glow('#ffc37a', 2.6),
    cove: glow('#ffb765', 1.7),
  }
  return cache
}
