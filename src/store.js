import { create } from 'zustand'

const params = new URLSearchParams(window.location.search)
const room = params.get('room')?.match(/^(G|\d+)-(\d+)$/)
/** `?clean=0..1` freezes the opening flight at that point with no page furniture, to export frames; `?clean=play` plays it. */
export const CLEAN = params.has('clean') ? { play: params.get('clean') === 'play', at: Math.min(1, Math.max(0, Number(params.get('clean')) || 0)), room: Boolean(room) } : null

const SHOWCASE_LOOK = { hour: 17.6, theme: 'bronze' }
const EXPLORE_LOOK = { hour: 15, theme: 'sand' }

/** Single source of truth for everything the UI can change. */
export const useStore = create((set) => ({
  // --- showcase: the opening page where visitors pick a floor and walk in ---
  mode: 'showcase', // 'showcase' or 'explore' (the plan viewer with all the controls)
  stage: CLEAN?.room ? 'inside' : 'hero', // 'hero' looks at the tower, 'entering' flies to a floor, 'inside' stands in a room
  pick: CLEAN?.room ? Math.min(12, Number(room[1]) || 0) : 9, // floor shown in the bar and lit on the tower
  stop: CLEAN?.room ? Math.max(0, Number(room[2]) - 1) : 0, // room within the floor, see data/tour.js
  hover: null, // floor under the pointer, outlined but not selected
  veil: false, // dark overlay that hides the cut between outside and inside
  photoFlight: true, // the photo-real opening video is still playing, see PhotoLayer
  lowPower: false, // set when the frame rate drops; turns the heavy effects off

  hour: SHOWCASE_LOOK.hour, // 0-24, drives sun, sky, fog and window glow
  playing: false, // animate a full day cycle
  theme: SHOWCASE_LOOK.theme, // facade colour theme, see lib/themes.js
  season: 'summer', // tree palette, see lib/themes.js
  labels: false, // place-name tags
  roomNames: true, // room, lift and stair tags on the selected floor
  traffic: !CLEAN, // moving cars
  effects: false, // AO + bloom + vignette; heavy on integrated GPUs, so opt-in
  autoRotate: false,
  buildKey: 0, // bump to replay the floor-by-floor build animation
  floor: null, // null = whole tower, -3..-1 basements, 0 (ground) .. 12
  floorMode: 'cut', // 'cut' hides floors above, 'only' shows just that floor
  viewRequest: { id: 0, name: 'tower', floor: null }, // bump id to fly the camera

  set: (patch) => set(patch),
  enter: () => set((s) => (s.stage === 'hero' ? { stage: 'entering', stop: 0, hover: null } : {})),
  leave: () => set({ stage: 'hero', stop: 0 }),
  setMode: (mode) => set({
    mode, stage: 'hero', stop: 0, veil: false, floor: null, playing: false,
    ...(mode === 'showcase' ? SHOWCASE_LOOK : EXPLORE_LOOK),
  }),
  replayBuild: () => set((s) => ({ buildKey: s.buildKey + 1 })),
  flyTo: (name) => set((s) => ({
    floor: s.floor < 0 ? null : s.floor, // leave the basement when flying elsewhere
    viewRequest: { id: s.viewRequest.id + 1, name, floor: null },
  })),
  /** Look straight down at the selected floor, the same way up as the drawing. */
  planView: () => set((s) => ({ viewRequest: { id: s.viewRequest.id + 1, name: 'plan', floor: s.floor } })),
  /** Select a floor (or null for all) and fly the camera to it. */
  selectFloor: (floor) =>
    set((s) => ({
      floor,
      viewRequest: { id: s.viewRequest.id + 1, name: floor === null ? 'tower' : 'floor', floor },
    })),
}))

/** View requests from buttons and keys, used up by ShowcaseRig on the next frame. */
export const viewInput = { zoom: 0, reset: false, keys: new Set() }

/** Tiny bridge so animated things can ask the sun to re-render its shadow map. */
export const shadowBus = { dirty: true }

/** Per-frame readable sky values (written by Lighting, read by windows/headlights). */
export const skyState = { night: 0, golden: 0, lamps: 0 } // lamps: how far the lights are on
