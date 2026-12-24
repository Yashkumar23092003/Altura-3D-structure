/**
 * Showcase tour: what each floor is called and which rooms can be walked into.
 * Room names must match a named room in plans.js; `nth` picks between rooms that share a name.
 *
 *   win      side of the room with the main windows (n, s, e, w)
 *   to       side the visitor looks towards; they stand at the opposite end
 *   feature  true puts a backlit stone wall on the `to` side
 *   set      furniture set, see lib/walkthrough.js
 */
const office = (room, win, to, feature = false) => ({ room, title: room, win, to, feature, set: 'office' })
const LIFT_LOBBY = { room: 'Lift lobby', title: 'Lift Lobby', win: 'e', to: 'n', feature: true, set: 'lobby' }
const BALCONY = { room: 'Balcony', title: 'The Balcony', win: 'e', to: 'n', feature: false, set: 'terrace', open: true }
const OFFICE_ROOMS = [office('Office 09', 'e', 's', true), office('Office 08', 'e', 'n', true), office('Office 01', 'w', 's')]
const OFFICES = { name: 'Office Floor', use: 'Offices', stops: [...OFFICE_ROOMS, LIFT_LOBBY] }

export const TOUR = {
  0: {
    name: 'Arrival & Retail', use: 'Lobby, shops',
    stops: [
      { room: 'Entrance lobby', title: 'Entrance Lobby', win: 'w', to: 'n', feature: true, set: 'lounge' },
      { room: 'Departmental store 02', title: 'Department Store 02', win: 'e', to: 'n', feature: true, set: 'shop' },
      LIFT_LOBBY,
    ],
  },
  1: {
    name: 'Shops & Offices', use: 'Shops, offices',
    stops: [{ room: 'Shop 02', title: 'Shop 02', win: 'e', to: 'n', feature: true, set: 'shop' }, office('Office 01', 'w', 's'), LIFT_LOBBY],
  },
  2: {
    name: 'Banquet & Dining', use: 'Banquet, dining, auditorium',
    stops: [
      { room: 'Banquet hall', title: 'Banquet Hall', win: 'n', to: 'e', feature: true, set: 'banquet' },
      { room: 'Restaurant 1', title: 'Restaurant 1', win: 'e', to: 's', feature: true, set: 'dining' },
      { room: 'Auditorium', title: 'Auditorium', win: 's', to: 'w', feature: false, set: 'auditorium' },
      { room: 'Sky terrace', title: 'Sky Terrace', win: 'n', to: 'w', feature: false, set: 'terrace', open: true },
    ],
  },
  3: { ...OFFICES, stops: [...OFFICE_ROOMS, BALCONY, LIFT_LOBBY] },
  4: OFFICES,
  5: OFFICES,
  6: {
    name: 'Refuge & Offices', use: 'Offices, refuge area',
    stops: [...OFFICE_ROOMS, { room: 'Refuge area', title: 'Refuge Area', win: 'n', to: 'w', feature: false, set: 'refuge' }, LIFT_LOBBY],
  },
  7: OFFICES,
  8: OFFICES,
  9: { ...OFFICES, stops: [...OFFICE_ROOMS, BALCONY, LIFT_LOBBY] },
  10: OFFICES,
  11: OFFICES,
  12: {
    name: 'Terrace & Café', use: 'Café, open terraces',
    stops: [
      { room: 'Cafe', title: 'The Café', win: 'n', to: 'w', feature: false, set: 'dining' },
      { room: 'Terrace', title: 'North Terrace', win: 'n', to: 'w', feature: false, set: 'terrace', open: true },
      { room: 'Terrace', nth: 2, title: 'South Terrace', win: 's', to: 'w', feature: false, set: 'terrace', open: true },
    ],
  },
}

export const floorCode = (floor) => (floor === 0 ? 'G' : String(floor).padStart(2, '0'))

/** Facade outline of each floor in model metres (x, z), as modelled in tower.glb. */
const TYPICAL = [
  [-18.87, -18.92], [11.07, -18.92], [11.07, -14.85], [15.14, -14.85], [15.14, -10.88], [18.92, -10.88], [18.92, 11.02], [15.14, 11.02],
  [15.14, 15.1], [11.07, 15.1], [11.07, 18.97], [-18.87, 18.97], [-18.87, 5.91], [-9.19, 5.91], [-9.19, -5.76], [-18.87, -5.76],
]
const OUTLINES = {
  0: [
    [-18.99, -29.17], [-10.25, -29.17], [-10.25, -25.17], [-1.75, -25.17], [-1.75, -21.28], [6.74, -21.28], [6.74, -18.78], [10.73, -18.78],
    [10.73, -10.69], [18.98, -10.69], [18.98, 10.9], [10.73, 10.9], [10.73, 19.04], [6.74, 19.04], [6.74, 25.18], [-14.74, 25.18], [-14.74, 6.3], [-18.99, 6.3],
  ],
  1: [
    [-18.85, -28.94], [-10.29, -28.94], [-10.29, -24.96], [-1.73, -24.96], [-1.73, -20.97], [6.88, -20.97], [6.88, -18.83], [10.71, -18.83],
    [19.07, -10.28], [19.07, 10.87], [10.71, 19.08], [-18.85, 19.08],
  ],
  2: [
    [-18.85, -18.74], [11, -18.74], [11, -10.68], [19.06, -10.68], [19.06, 11.01], [11, 11.01], [11, 19.07], [-18.85, 19.07],
    [-18.85, 6.04], [-9.2, 6.04], [-9.2, -5.71], [-18.85, -5.71],
  ],
}
export const outlineOf = (floor) => OUTLINES[floor] ?? TYPICAL

/** Floor plate in square metres, measured from the outline above. */
export function plateArea(floor) {
  const p = outlineOf(floor)
  return Math.abs(p.reduce((sum, [x, z], i) => {
    const [x2, z2] = p[(i + 1) % p.length]
    return sum + x * z2 - x2 * z
  }, 0) / 2)
}
