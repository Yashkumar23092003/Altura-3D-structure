import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/** Seeded RNG so the generated textures are identical on every load. */
export function makeRng(seed = 11) {
  let h = seed
  return () => (h = (h * 16807) % 2147483647) / 2147483647
}

function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 8
  return tex
}

/** Speckled concrete/asphalt/grass style noise over a base colour. */
export function noiseTexture(rng, base, strength, speck) {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 5000; i++) {
      const v = rng() < 0.5 ? 0 : 255
      ctx.fillStyle = `rgba(${v},${v},${v},${rng() * strength})`
      ctx.fillRect(rng() * w, rng() * h, speck, speck)
    }
  })
}

/** One window-with-sill tile, repeated over building walls. */
export function windowTexture() {
  return canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 128, 128)
    ctx.fillStyle = 'rgba(0,0,0,.12)'
    ctx.fillRect(0, 0, 128, 7)
    ctx.fillStyle = '#d9d5cc'
    ctx.fillRect(22, 30, 84, 68)
    ctx.fillStyle = '#3d5266'
    ctx.fillRect(27, 35, 74, 56)
    ctx.fillStyle = '#6f8aa3'
    ctx.fillRect(27, 35, 35, 56)
    ctx.fillStyle = '#e8e4da'
    ctx.fillRect(62, 35, 4, 56)
    ctx.fillStyle = 'rgba(0,0,0,.25)'
    ctx.fillRect(20, 98, 88, 6)
  })
}
