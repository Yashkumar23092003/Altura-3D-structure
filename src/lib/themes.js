/** Facade colour themes. Each colour is lerped smoothly when the theme changes. */
export const THEMES = {
  bronze: { label: 'Bronze',     swatch: '#a8673a', wall: '#e9ddcc', band: '#b98d5f', frame: '#57412f', fins: '#a8845c', glass: '#6f7f8c' },
  sand:   { label: 'Sand',       swatch: '#e3c99a', wall: '#efebe3', band: '#f4f2ec', frame: '#3b3f45', fins: '#8c6a45', glass: '#5f87a6' },
  slate:  { label: 'Slate',      swatch: '#4a5a6b', wall: '#c9d1d8', band: '#e4e8ec', frame: '#1f262d', fins: '#3d4f63', glass: '#4a7a9c' },
  terra:  { label: 'Terracotta', swatch: '#c9684a', wall: '#e8c4b0', band: '#f3e0d3', frame: '#4a2f26', fins: '#b5502f', glass: '#6a8fa0' },
  mint:   { label: 'Mint',       swatch: '#6bbfa3', wall: '#dcebe3', band: '#eef6f1', frame: '#2c4a42', fins: '#3f9a82', glass: '#4f94a0' },
  violet: { label: 'Dusk',       swatch: '#8b6fd0', wall: '#e2dcf0', band: '#f1eef8', frame: '#2f2a4a', fins: '#7557c2', glass: '#6a7fb8' },
}

/** Tree canopy palettes, picked per instance by index. */
export const SEASONS = {
  spring: { label: 'Spring', swatch: '#8fd16a', leaves: ['#7fc45a', '#9ad46f', '#6fb84e', '#b4df7d', '#f2a6c4'] },
  summer: { label: 'Summer', swatch: '#4f7a32', leaves: ['#4f7a32', '#5f8a3a', '#3f6b2c', '#6d9444', '#557f3d'] },
  autumn: { label: 'Autumn', swatch: '#d9822b', leaves: ['#d9822b', '#c0501f', '#e6a93a', '#9c3d1c', '#8a9a34'] },
}

export const CAR_COLORS = ['#d8d8d8', '#24262b', '#a62b22', '#2a4f8f', '#8b9096', '#e0b21f']
