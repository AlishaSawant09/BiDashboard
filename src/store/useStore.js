// ---------------------------------------------------------------------------
// Global state (Zustand)
// ---------------------------------------------------------------------------
// Why Zustand: the state here is small, shared, and read by many sibling
// components (filters drive every chart). Redux would be heavy ceremony for
// this; prop-drilling or bare Context would re-render the whole tree on every
// keystroke. Zustand gives selective subscriptions (components re-render only
// for the slice they read) with almost no boilerplate.
//
// The *data* (thousands of rows) never lives in the store — it stays in the
// datasets module and is derived on demand. The store holds only lightweight
// user intent: which dataset, which filters, and the list of chart specs. That
// keeps state serialisable and cheap to persist.
// ---------------------------------------------------------------------------
import { create } from 'zustand'
import { DATASETS } from '../data/datasets'

const STORAGE_KEY = 'prism.dashboards.v1'

// Starter dashboards — one per dataset — so the tool is never a blank page.
function starterCharts(datasetId) {
  if (datasetId === 'saas') {
    return [
      { id: 'c1', title: 'Revenue over time', type: 'area', measure: 'revenue', agg: 'sum', dimension: 'date', series: '__none__', size: 'lg' },
      { id: 'c2', title: 'Revenue by region', type: 'bar', measure: 'revenue', agg: 'sum', dimension: 'region', series: '__none__', size: 'md' },
      { id: 'c3', title: 'Revenue by segment', type: 'donut', measure: 'revenue', agg: 'sum', dimension: 'segment', series: '__none__', size: 'md' },
      { id: 'c4', title: 'Deals by channel', type: 'hbar', measure: 'deals', agg: 'sum', dimension: 'channel', series: '__none__', size: 'md' },
      { id: 'c5', title: 'Revenue by plan over time', type: 'bar', measure: 'revenue', agg: 'sum', dimension: 'date', series: 'plan', size: 'md' },
    ]
  }
  return [
    { id: 'r1', title: 'Sales over time', type: 'area', measure: 'sales', agg: 'sum', dimension: 'date', series: '__none__', size: 'lg' },
    { id: 'r2', title: 'Sales by store', type: 'bar', measure: 'sales', agg: 'sum', dimension: 'store', series: '__none__', size: 'md' },
    { id: 'r3', title: 'Sales by category', type: 'donut', measure: 'sales', agg: 'sum', dimension: 'category', series: '__none__', size: 'md' },
    { id: 'r4', title: 'Units by payment method', type: 'hbar', measure: 'units', agg: 'sum', dimension: 'method', series: '__none__', size: 'md' },
  ]
}

// KPI tiles shown above each dashboard.
function starterKpis(datasetId) {
  if (datasetId === 'saas') {
    return [
      { id: 'k1', measure: 'revenue', agg: 'sum', label: 'Total revenue' },
      { id: 'k2', measure: 'deals', agg: 'sum', label: 'Deals won' },
      { id: 'k3', measure: 'revenue', agg: 'avg', label: 'Avg deal size' },
      { id: 'k4', measure: 'seats', agg: 'sum', label: 'Seats sold' },
    ]
  }
  return [
    { id: 'k1', measure: 'sales', agg: 'sum', label: 'Total sales' },
    { id: 'k2', measure: 'transactions', agg: 'sum', label: 'Transactions' },
    { id: 'k3', measure: 'sales', agg: 'avg', label: 'Avg basket' },
    { id: 'k4', measure: 'units', agg: 'sum', label: 'Units sold' },
  ]
}

function defaultState() {
  const boards = {}
  for (const id of Object.keys(DATASETS)) {
    boards[id] = { charts: starterCharts(id), kpis: starterKpis(id) }
  }
  return boards
}

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    // Merge: make sure any newly-added dataset still gets its starter board.
    const base = defaultState()
    return { ...base, ...parsed }
  } catch {
    return defaultState()
  }
}

let nextId = 1000
const genId = () => `c${nextId++}`

export const useStore = create((set, get) => ({
  datasetId: 'saas',
  boards: loadPersisted(),

  // Which top-level view is showing: the cross-dataset 'overview' or a
  // per-dataset 'dashboard'. Starts on the dashboard (unchanged default).
  view: 'dashboard',

  // Cross-dashboard UI state
  filters: {}, // { [field]: string[] }
  dateRange: null, // { from, to } | null
  builderOpen: false,
  editingChart: null, // chart spec being edited, or a draft for a new chart
  theme: (typeof localStorage !== 'undefined' && localStorage.getItem('prism.theme')) || 'light',

  // --- persistence ---
  persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(get().boards))
    } catch {
      /* storage full / unavailable — non-fatal, board just won't survive reload */
    }
  },

  // --- view switching ---
  setView(view) {
    set({ view })
  },

  // --- dataset switching ---
  setDataset(datasetId) {
    // Picking a dataset always drops you into its dashboard.
    set({ datasetId, view: 'dashboard', filters: {}, dateRange: null })
  },

  // --- theme ---
  toggleTheme() {
    const theme = get().theme === 'light' ? 'dark' : 'light'
    try { localStorage.setItem('prism.theme', theme) } catch { /* ignore */ }
    set({ theme })
  },

  // --- filters ---
  toggleFilter(field, value) {
    const filters = { ...get().filters }
    const cur = filters[field] ? [...filters[field]] : []
    const i = cur.indexOf(value)
    if (i >= 0) cur.splice(i, 1)
    else cur.push(value)
    if (cur.length) filters[field] = cur
    else delete filters[field]
    set({ filters })
  },
  clearFilterField(field) {
    const filters = { ...get().filters }
    delete filters[field]
    set({ filters })
  },
  clearAllFilters() {
    set({ filters: {}, dateRange: null })
  },
  setDateRange(dateRange) {
    set({ dateRange })
  },

  // --- chart builder ---
  openBuilder(chart = null) {
    set({ builderOpen: true, editingChart: chart })
  },
  closeBuilder() {
    set({ builderOpen: false, editingChart: null })
  },
  saveChart(spec) {
    const { datasetId, boards } = get()
    const board = boards[datasetId]
    let charts
    if (spec.id && board.charts.some((c) => c.id === spec.id)) {
      charts = board.charts.map((c) => (c.id === spec.id ? spec : c))
    } else {
      charts = [...board.charts, { ...spec, id: genId() }]
    }
    set({
      boards: { ...boards, [datasetId]: { ...board, charts } },
      builderOpen: false,
      editingChart: null,
    })
    get().persist()
  },
  removeChart(id) {
    const { datasetId, boards } = get()
    const board = boards[datasetId]
    set({
      boards: {
        ...boards,
        [datasetId]: { ...board, charts: board.charts.filter((c) => c.id !== id) },
      },
    })
    get().persist()
  },
  resizeChart(id, size) {
    const { datasetId, boards } = get()
    const board = boards[datasetId]
    set({
      boards: {
        ...boards,
        [datasetId]: {
          ...board,
          charts: board.charts.map((c) => (c.id === id ? { ...c, size } : c)),
        },
      },
    })
    get().persist()
  },
  resetBoard() {
    const { datasetId, boards } = get()
    set({
      boards: {
        ...boards,
        [datasetId]: { charts: starterCharts(datasetId), kpis: starterKpis(datasetId) },
      },
    })
    get().persist()
  },
}))
