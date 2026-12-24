import { Color, MathUtils, Vector3 } from 'three'

const { smoothstep, lerp, clamp } = MathUtils
const c = (hex) => new Color(hex)

const FOG_DAY = c('#d9e3ea')
const FOG_GOLD = c('#f3b98a')
const FOG_NIGHT = c('#0b1226')
const SUN_LOW = c('#ff8a3d')
const SUN_HIGH = c('#fff4d8')
const MOON = c('#8fa8ff')
const HEMI_SKY_DAY = c('#b9d9ff')
const HEMI_SKY_NIGHT = c('#1a2540')
const HEMI_GROUND_DAY = c('#8a8680')
const HEMI_GROUND_NIGHT = c('#0f1320')

const MOON_DIR = new Vector3(-0.4, 0.8, 0.3).normalize()

/**
 * Everything that depends on the clock, computed from a 0-24 hour value.
 * Pure function: call it every frame, it only allocates the returned object.
 */
export function sampleTime(hour) {
  const a = ((hour - 6) / 12) * Math.PI // sunrise 06:00 in the east (+x), sunset 18:00 in the west
  const sunDir = new Vector3(Math.cos(a), Math.sin(a), 0.45).normalize()
  const elev = sunDir.y // -1..1 (negative = below horizon)

  const day = smoothstep(elev, -0.05, 0.14) // 0 night -> 1 day
  const night = 1 - smoothstep(elev, -0.12, 0.1)
  const golden = clamp(1 - elev / 0.4, 0, 1) * smoothstep(elev, -0.12, 0.02)

  const lightDir = new Vector3().lerpVectors(MOON_DIR, sunDir, day).normalize()
  const lightColor = new Color().lerpColors(SUN_LOW, SUN_HIGH, smoothstep(elev, 0, 0.45))
  lightColor.lerp(MOON, 1 - day)
  const lightIntensity = lerp(0.45, 2.6 * smoothstep(elev, 0, 0.3) + 0.25, day)

  const fog = new Color().lerpColors(FOG_DAY, FOG_NIGHT, night).lerp(FOG_GOLD, golden * (1 - night))

  return {
    sunDir,
    lightDir,
    lightColor,
    lightIntensity,
    hemiSky: new Color().lerpColors(HEMI_SKY_NIGHT, HEMI_SKY_DAY, day),
    hemiGround: new Color().lerpColors(HEMI_GROUND_NIGHT, HEMI_GROUND_DAY, day),
    hemiIntensity: lerp(0.4, 0.75, day),
    envIntensity: lerp(0.15, 0.4, day),
    fog,
    night,
    golden,
  }
}

export function clockLabel(hour) {
  const h = Math.floor(hour) % 24
  const m = Math.floor((hour % 1) * 60)
  const phase =
    hour < 5 || hour >= 20 ? 'Night' : hour < 7.5 ? 'Sunrise' : hour < 16.5 ? 'Day' : hour < 19 ? 'Sunset' : 'Dusk'
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} · ${phase}`
}
