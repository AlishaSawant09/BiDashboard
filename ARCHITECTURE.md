# Architecture

Prism is a **client-side single-page app**. All computation (filtering,
aggregation, chart config) happens in the browser over in-memory data. This is the
right shape for a prototype and — critically — the interfaces are drawn so that the
compute layer can move to a server later **without touching the UI**.

## System diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                  App.jsx                                    │
│                     (theme effect · builder mount)                         │
│                                                                            │
│  ┌──────────┐   ┌───────────────────────── main ───────────────────────┐  │
│  │ Sidebar  │   │  Topbar                                               │  │
│  │          │   │  ┌────────────────── Dashboard ─────────────────────┐ │  │
│  │ dataset  │   │  │  FilterBar   → toggles store.filters             │ │  │
│  │ switch   │   │  │  KpiRow      ← rows                               │ │  │
│  │ theme    │   │  │  Grid of ChartCard ← rows                        │ │  │
│  └──────────┘   │  │        └─ PlotFigure (react-plotly.js)           │ │  │
│                 │  └──────────────────────────────────────────────────┘ │  │
│                 └───────────────────────────────────────────────────────┘  │
│                         ChartBuilder (modal, live preview)                  │
└───────────────┬───────────────────────────────┬───────────────────────────┘
                │ reads/writes                   │ pure functions
        ┌───────▼────────┐              ┌─────────▼──────────────────────────┐
        │  store          │             │  lib/                               │
        │  (Zustand)      │             │   aggregate.js  applyFilters,       │
        │  · datasetId    │             │                 groupBy, pivot      │
        │  · filters      │────rows────▶│   chartConfig.js buildFigure/Table  │
        │  · dateRange    │  derived    │   format.js     display formatting  │
        │  · boards{}     │  in         │   palette.js    validated colors    │
        │  · theme        │  Dashboard  │                                     │
        └───────┬─────────┘             └─────────────────────────────────────┘
                │ persist()                          ▲
        ┌───────▼─────────┐              ┌────────────┴──────────────┐
        │  localStorage   │              │  data/datasets.js          │
        │  (board specs)  │              │  seeded sample rows +      │
        └─────────────────┘              │  schema (dims/measures)    │
                                         └────────────────────────────┘
```

## Component structure

- **App** — shell: sidebar + main, mounts the builder modal, syncs `data-theme`.
- **Sidebar** — dataset switcher, theme toggle. Each dataset is its own dashboard.
- **Dashboard** — owns the **single most important derivation**: `rows = applyFilters(...)`,
  memoised and passed down. Filtering runs **once per change**, not once per chart.
- **FilterBar** — dimension filter pills (searchable, multi-select, with counts) +
  a date-range preset picker. Writes to the store; reads nothing chart-specific.
- **KpiRow / Kpi** — stat tiles with an inline-SVG sparkline and a vs.-prior-period
  delta. Sparklines are hand-rolled SVG, not Plotly, so KPIs stay instant.
- **ChartCard** — renders one chart spec: builds a Plotly figure (or a table) and
  wraps it with a title, a plain-English sub-line, and a size/edit/remove menu.
- **ChartBuilder** — the sentence UI + live preview. Edits a *draft spec*, commits
  to the store on save.
- **PlotFigure** — memoised wrapper over `react-plotly.js` built from the **basic**
  Plotly distribution.

## State management (Zustand — and why)

State is small, shared, and read by many siblings (one filter change must reach
every chart). Zustand gives **selective subscriptions** — a component re-renders
only for the slice it selects — with almost no boilerplate. Redux would be
ceremony for this size; bare Context would re-render the whole tree on each
keystroke in a filter search box.

**Key discipline: data is not state.** The thousands of rows live in
`data/datasets.js` and are *derived on demand*. The store holds only serialisable
**intent**:

```
{ datasetId, filters, dateRange, theme,
  boards: { [datasetId]: { charts: ChartSpec[], kpis: Kpi[] } } }
```

A `ChartSpec` is a tiny plain object:

```js
{ id, title, type, measure, agg, dimension, series, size }
```

Because specs are plain data, the whole board **serialises to localStorage for
free**, and a chart is fully reproducible from its spec + the dataset.

## Data flow (unidirectional)

1. User toggles a filter → `store.filters` updates.
2. `Dashboard` recomputes `rows` (memoised on `dataset + filters + dateRange`).
3. `rows` flows down to `KpiRow` and every `ChartCard`.
4. Each card memoises its Plotly figure on `(spec, rows, theme)` — so an unrelated
   filter that doesn't change a card's inputs won't re-render its chart.

Rendering is a **pure function of state**: `figure = buildFigure(spec, dataset, rows, theme)`.

## Scalability & cost considerations

- **Bundle cost:** switched Plotly from the full dist (**4.7 MB**) to
  `plotly.js-basic-dist-min` (**1.1 MB / 383 KB gzip**) after confirming only
  bar/scatter/pie traces are used. Plotly is a **separate manual chunk**, so it
  caches independently and the app shell (57 KB gzip) loads first.
- **Data scale:** aggregation is O(rows) per chart, fine for tens of thousands of
  rows. The `groupBy(rows, dimension, measure, agg)` / `pivot(...)` signatures are
  deliberately **query-shaped**. To scale to millions of rows, swap the body of
  those functions for a server call (or **DuckDB-WASM**) that returns the same
  `{ labels, values }` — **no component changes**. Charts already consume
  aggregated results, never raw rows.
- **Render cost:** memoised derivations mean N charts don't each re-filter the
  dataset; filtering is done once and shared.
- **Persistence cost:** localStorage now; because only lightweight specs are
  stored (never data), moving to a `GET/PUT /dashboards` API is a drop-in.
- **Categorical safety:** the "top-N + Other" fold in `groupBy` caps series count,
  which bounds both color usage and DOM/trace count regardless of cardinality.

## Why plain CSS (no component library)

Visual craft was a first-class goal. A design-token layer (`index.css` `:root`)
gives total control over hierarchy, spacing, and motion, and makes theming a
single `data-theme` attribute swap. No framework styles to override, smaller
bundle, and every pixel is intentional.
