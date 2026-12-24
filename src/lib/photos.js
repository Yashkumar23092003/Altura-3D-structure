import { floorCode } from '../data/tour.js'

const found = import.meta.glob('../photos/*.{jpg,png,webp,mp4}', { eager: true, query: '?url', import: 'default' })
const byName = Object.fromEntries(Object.entries(found).map(([path, url]) => [path.split('/').pop().replace(/\.\w+$/, ''), url]))

/** Photo-real files, picked up from src/photos/ by name. Undefined means "stay in live 3D". */
export const TOWER_PHOTO = byName.tower
export const FLIGHT_VIDEO = TOWER_PHOTO && byName.flight
export const roomPhoto = (floor, stop) => byName[`room-${floorCode(floor)}-${stop + 1}`]

export const PHOTO_ASPECT = 16 / 9
/** Lens that makes the 3D view line up with a 16:9 photo shown with object-fit: cover. */
export function matchPhoto(fov, aspect) {
  if (aspect <= PHOTO_ASPECT) return fov
  return (2 * Math.atan((Math.tan((fov * Math.PI) / 360) * PHOTO_ASPECT) / aspect) * 180) / Math.PI
}
