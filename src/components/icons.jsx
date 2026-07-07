// Inline SVG icons — stroke-based, 24×24 viewBox, inherit currentColor.
// Kept in one file so the icon language stays consistent across the app.
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' }

export const Icon = {
  prism: (p) => (
    <svg viewBox="0 0 24 24" {...p}><polygon points="12,3 21,19 3,19" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /><line x1="12" y1="3" x2="12" y2="19" stroke="#fff" strokeWidth="1.4" opacity="0.7" /></svg>
  ),
  cloud: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.2 11 4 4 0 0 0 7 19z" /></svg>),
  store: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M3 9l1.5-5h15L21 9M4 9v10h16V9M4 9h16M9 19v-5h6v5" /></svg>),
  grid: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>),
  filter: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M3 5h18l-7 8v6l-4 2v-8z" /></svg>),
  plus: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M12 5v14M5 12h14" /></svg>),
  chevron: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M6 9l6 6 6-6" /></svg>),
  check: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M5 12l5 5L19 7" /></svg>),
  x: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>),
  dots: (p) => (<svg viewBox="0 0 24 24" fill="currentColor" {...p}><circle cx="12" cy="5" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="12" cy="19" r="1.7" /></svg>),
  edit: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z" /></svg>),
  trash: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" /></svg>),
  resize: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" /></svg>),
  sun: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" /></svg>),
  moon: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>),
  arrowUp: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M12 19V5M6 11l6-6 6 6" /></svg>),
  arrowDown: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M12 5v14M6 13l6 6 6-6" /></svg>),
  spark: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M12 3l1.9 5.5L19 10l-4.4 3.2L16 19l-4-3-4 3 1.4-5.8L5 10l5.1-1.5z" /></svg>),
  info: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>),
  reset: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M4 4v6h6M20 20v-6h-6M20 9a8 8 0 0 0-14.9-3M4 15a8 8 0 0 0 14.9 3" /></svg>),
  download: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M12 3v12M7 10l5 5 5-5M4 21h16" /></svg>),
  // metric / KPI icons
  dollar: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M12 2v20M17 6.5C17 4.6 14.8 4 12 4S7 4.9 7 7s2.2 2.8 5 3.2 5 1.2 5 3.3-2.2 3-5 3-5-1-5-2.5" /></svg>),
  target: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /></svg>),
  gauge: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M12 13l4-4M3.5 15a9 9 0 1 1 17 0" /><circle cx="12" cy="13" r="1.3" fill="currentColor" /></svg>),
  users: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><circle cx="9" cy="8" r="3.2" /><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 20a6 6 0 0 0-3-5.2" /></svg>),
  cart: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M3 4h2l2.4 12.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L21 8H6" /><circle cx="9" cy="20" r="1.3" /><circle cx="18" cy="20" r="1.3" /></svg>),
  receipt: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M5 3v18l2-1.4L9 21l2-1.4L13 21l2-1.4L17 21l2-1.4V3l-2 1.4L15 3l-2 1.4L11 3 9 4.4 7 3z" /><path d="M8 8h8M8 12h8" /></svg>),
  box: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8" /></svg>),
  pulse: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M3 12h4l2-6 4 12 2-6h6" /></svg>),
  layers: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5" /></svg>),
  // chart-type icons
  bar: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></svg>),
  hbar: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M4 4h10M4 10h16M4 16h7M4 21V3" /></svg>),
  line: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M3 17l5-6 4 3 8-9M3 21h18" /></svg>),
  area: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M3 16l5-5 4 2 8-7v13H3z" /></svg>),
  pie: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><path d="M12 3v9l7 5A9 9 0 1 0 12 3z" /></svg>),
  donut: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3.4" /><path d="M12 3v5" /></svg>),
  table: (p) => (<svg viewBox="0 0 24 24" {...S} {...p}><rect x="3" y="4" width="18" height="16" rx="1.5" /><path d="M3 9h18M3 14h18M9 4v16" /></svg>),
}

export const CHART_TYPE_META = [
  { type: 'bar', label: 'Bar', icon: 'bar' },
  { type: 'hbar', label: 'Horizontal', icon: 'hbar' },
  { type: 'line', label: 'Line', icon: 'line' },
  { type: 'area', label: 'Area', icon: 'area' },
  { type: 'donut', label: 'Donut', icon: 'donut' },
  { type: 'pie', label: 'Pie', icon: 'pie' },
  { type: 'table', label: 'Table', icon: 'table' },
]
