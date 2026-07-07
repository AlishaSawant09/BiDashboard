# Prism — a BI dashboard for people who don't write SQL

> **See your business clearly.** Ask a question in plain English, get a chart.

Prism is a focused BI dashboarding tool built for **business users with no technical
background**. It is not a Looker clone — it is a sharp, opinionated subset of what a
BI tool does, executed cleanly.

**Live demo:** _deploy with the one command in [Deploying](#deploying) — the built
`dist/` is a static bundle that runs on any host (Vercel, Netlify, GitHub Pages)._

---

## 1. The analysis — what I found

I studied **Looker** and **Metabase** (both aimed, in different ways, at
less-technical users) and read the marketing/UX of Power BI and Tableau. One
pattern dominates:

| Tool | Where it loses a business user |
|------|-------------------------------|
| **Looker** | Powerful, but everything real lives in **LookML** — a modelling language. A business user cannot build a metric without a data team. |
| **Power BI / Tableau** | A canvas with hundreds of shelves, marks, and menus. The blank-canvas cold-start is paralysing. DAX/calculated fields are code by another name. |
| **Metabase** | The friendliest of the set — but the "custom question" builder still exposes joins, SQL toggles, and a notebook metaphor that assumes data-model literacy. |

**The core insight:** the barrier for a business user is not charting — it's the
**mental model**. Existing tools ask the user to think in *tables, joins, fields,
and aggregations* before they can ask a question. A business user thinks in
**sentences**: _"What's my total revenue by region?"_

So I decided to act on one thing and do it well:

> **Collapse the entire query-building experience into a single plain-English
> sentence, with a live preview — and never show the user a field list, a join,
> or the word "aggregate."**

## 2. The design decisions — what I built and why

Everything below is a deliberate choice, not a copied feature.

### The sentence builder (the point of view)
The chart builder is one line:

> _Show me the **[Total]** **[Revenue]** by **[Region]** split by **[nothing]**._

Each **bracketed word is a dropdown**. There is no field tray, no shelves, no
formula bar. "Aggregation" becomes the word *Total / Average / Count*. A second
breakdown ("split by") is optional and tucked away, so the simple case stays
simple and power is available without clutter. A **live preview** updates on every
change, so the user learns by seeing, not by reading docs.

### No blank canvas
Every dataset opens with a **starter dashboard** — KPIs and five charts already
built. A business user is never staring at an empty screen wondering where to
begin. They *edit from working examples*, which is how non-technical users
actually learn tools.

### Cross-filtering that just works
One filter bar sits above the board. Pick `Region = Europe` and **every KPI and
chart updates at once** — no per-chart configuration, no "apply." Date ranges are
**presets** ("Last 90 days"), never a calendar-math exercise.

### Visual craft is a system, not a coat of paint
- The chart palette is the **validated data-viz palette** from a design method I
  ran a colorblind-safety validator against (adjacent-hue ΔE ≥ 12). Categorical
  hues are assigned in a **fixed order, never cycled**; a 9th category folds into
  "Other" rather than inventing a color.
- **Single-series bars are one hue** (the category labels carry identity) — no
  rainbow-by-rank. Multi-series and pie/donut use the categorical ramp, where
  distinct colors actually mean something.
- **Never a dual-axis chart.** Recessive gridlines, thin marks, generous spacing.
- **Light and dark are both hand-authored** — dark mode re-steps the chart hues
  for the dark surface; it is not an inverted flip.
- One brand identity throughout: a refracted **indigo→violet "prism."**

### No code, ever
The end user never sees SQL, a formula, a field type, or a join. The word
"dimension" and "measure" never appear in the UI — they're "break down by" and the
list of things you can measure.

## 3. What I'd build next with another week

1. **Data upload (CSV/Excel)** with automatic dimension/measure detection, so the
   tool works on the user's *own* data — the aggregation engine already accepts any
   row shape, so this is mostly an ingest + type-inference UI.
2. **Drag-to-rearrange dashboards** (react-grid-layout) and per-user saved views.
3. **Drill-down** — click a bar to filter the whole board to that value.
4. **A real backend**: push aggregation to the server (or DuckDB-WASM) so datasets
   scale from thousands of rows to millions. The `groupBy`/`pivot` interface is
   already shaped like a query, so this is a swap, not a rewrite (see ARCHITECTURE).
5. **Shareable links & scheduled email snapshots** — the export path business users
   ask for first.
6. **Natural-language entry** — a text box ("revenue by plan last quarter") that
   fills the sentence slots via an LLM, with the sentence as the reviewable,
   editable intermediate representation.

## 4. Which AI tools I used and why

- **Claude (Anthropic)** as the primary pair — scaffolding the Vite/React app,
  writing the aggregation engine and the Plotly config layer, and generating the
  deterministic sample datasets. I directed it to keep the *data* out of global
  state and derive it, and to route all chart styling through one config module.
- A **data-visualization design method** (a structured skill with a runnable
  colorblind-safety **validator**) to pick the chart palette — so color choices are
  *computed and verified*, not eyeballed. This is where AI moved me fastest: getting
  a provably accessible palette in seconds instead of hand-tuning hex values.
- I made the judgment calls AI shouldn't: the **sentence-builder concept**, the
  scope cut (no upload, two curated datasets), switching Plotly to the **`basic`
  distribution** (4.7 MB → 1.1 MB) once I confirmed I only use bar/scatter/pie, and
  every UX tradeoff in section 2.

---

## Tech stack & why

| Choice | Why |
|--------|-----|
| **React + Vite** | Required (React); Vite for instant HMR and a lean static build. |
| **Plotly** (`plotly.js-basic-dist-min`) | Required for charts. The `basic` build ships only the traces I use — a real cost/perf win. |
| **Zustand** | Filters drive every chart; I need shared state with selective subscriptions and no boilerplate. Redux would be ceremony; bare Context would over-render. |
| **Plain CSS + design tokens** | No UI kit. A token system (one file) gives full control over craft and a one-attribute light/dark swap — no framework to fight. |
| **localStorage persistence** | Dashboards survive reloads with zero backend — right for a prototype, and cleanly replaceable with an API. |

See **[ARCHITECTURE.md](./ARCHITECTURE.md)** for component structure, data flow,
state management, and scalability.

## Running locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static bundle in dist/
npm run preview  # serve the production build
```

## Deploying

The build output is fully static. Any of:

```bash
# Vercel
npx vercel deploy --prod

# Netlify
npx netlify deploy --prod --dir=dist

# GitHub Pages / any static host: serve the dist/ folder
```

`vercel.json` and `netlify.toml` are included with SPA-friendly defaults.
