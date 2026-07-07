// The validated data-viz palette (from the dataviz design method).
// Categorical hues are assigned in FIXED ORDER, never cycled — a 9th series
// folds into "Other" upstream in aggregate.js.

// Pink ↔ blue family — vibrant pinks, roses, violets and blues.
export const CATEGORICAL = {
  light: ['#6d8bff', '#e968c4', '#a855f7', '#3b82f6', '#ec4899', '#818cf8', '#f472b6', '#22d3ee'],
  dark: ['#8aa2ff', '#f47ed3', '#c084fc', '#60a5fa', '#f472b6', '#a5b4fc', '#f9a8d4', '#67e8f9'],
}

// Single-hue sequential ramp (blue) for magnitude encodings.
export const SEQUENTIAL_BLUE = [
  '#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95', '#0d366b',
]

export const CHROME = {
  light: {
    surface: '#ffffff',
    plot: '#ffffff',
    gridline: '#e8e7e1',
    baseline: '#c9c8c0',
    textPrimary: '#141414',
    textSecondary: '#57565270',
    muted: '#8a8983',
  },
  dark: {
    surface: '#17171c',
    plot: '#17171c',
    gridline: '#2a2a30',
    baseline: '#3a3a42',
    textPrimary: '#f4f4f6',
    textSecondary: '#a8a8b0',
    muted: '#7d7d86',
  },
}

export function seriesColor(index, mode = 'light') {
  const ramp = CATEGORICAL[mode] || CATEGORICAL.light
  return ramp[index % ramp.length]
}
