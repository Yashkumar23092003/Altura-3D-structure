import { create } from 'zustand'

/** Single source of truth for everything the UI can change. */
export const useStore = create((set) => ({
  hour: 15, // 0-24, drives sun, sky, fog and window glow
  playing: false, // animate a full day cycle
  theme: 'sand', // facade colour theme, see lib/themes.js
  season: 'summer', // tree palette, see lib/themes.js
  labels: false, // place-name tags
  traffic: true, // moving cars
  effects: true, // AO + bloom + vignette
  autoRotate: false,
  buildKey: 0, // bump to replay the floor-by-floor build animation
  floor: null, // null = whole tower, otherwise 0 (ground) .. 11
  floorMode: 'cut', // 'cut' hides floors above, 'only' shows just that floor
  viewRequest: { id: 0, name: 'tower', floor: null }, // bump id to fly the camera

  set: (patch) => set(patch),
  replayBuild: () => set((s) => ({ buildKey: s.buildKey + 1 })),
  flyTo: (name) => set((s) => ({ viewRequest: { id: s.viewRequest.id + 1, name, floor: null } })),
  /** Select a floor (or null for all) and fly the camera to it. */
  selectFloor: (floor) =>
    set((s) => ({
      floor,
      viewRequest: { id: s.viewRequest.id + 1, name: floor === null ? 'tower' : 'floor', floor },
    })),
}))

/** Tiny bridge so animated things can ask the sun to re-render its shadow map. */
export const shadowBus = { dirty: true, animating: 0 }

/** Per-frame readable sky values (written by Lighting, read by windows/headlights). */
export const skyState = { night: 0, golden: 0 }
