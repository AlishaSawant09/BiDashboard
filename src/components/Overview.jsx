import { useMemo } from 'react'
import { useStore } from '../store/useStore'
import { DATASET_LIST } from '../data/datasets'
import {
  measureTotal,
  groupBy,
  sparkSeries,
  autoGranularity,
} from '../lib/aggregate'
import { formatValue, formatDateLabel } from '../lib/format'
import { Icon } from './icons'

// Per-dataset accent so each summary card reads as its own thing.
// Each entry is a [from, to] pair used for a left→right gradient stroke so the
// trend line has depth instead of a flat single hue.
const ACCENTS = [
  { solid: '#e968c4', from: '#ff7ec7', to: '#6d8bff' }, // pink → blue
  { solid: '#6d8bff', from: '#7aa0ff', to: '#d16bff' }, // blue → pink
  { solid: '#a855f7', from: '#c084fc', to: '#5b8dff' }, // violet → blue
  { solid: '#ec4899', from: '#f472b6', to: '#818cf8' }, // rose → indigo
]

// A wide area sparkline — decoration for the trend, drawn inline (no Plotly).
function Spark({ accent, values, w = 260, h = 60 }) {
  if (!values || values.length < 2) return null
  const pad = 3
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1
  const step = (w - pad * 2) / (values.length - 1)
  const pts = values.map((v, i) => [
    pad + i * step,
    h - pad - ((v - min) / span) * (h - pad * 2),
  ])
  const line = pts
    .map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(' ')
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${h} L${pts[0][0].toFixed(1)} ${h} Z`
  const uid = accent.solid.replace(/[^a-z0-9]/gi, '')
  const fillId = 'ovf-' + uid
  const strokeId = 'ovs-' + uid
  return (
    <svg className="ov-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent.to} stopOpacity="0.32" />
          <stop offset="100%" stopColor={accent.from} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={strokeId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={accent.from} />
          <stop offset="100%" stopColor={accent.to} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${fillId})`} />
      <path
        d={line}
        fill="none"
        stroke={`url(#${strokeId})`}
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

// Build a summary for one dataset — the whole dataset, unfiltered (this is a
// bird's-eye view, so filters intentionally don't apply here).
function summarize(ds, accent) {
  const rows = ds.rows
  const primary = ds.measures[0]
  const secondary = ds.measures[2] || ds.measures[1]
  const gran = autoGranularity(rows, ds.dateField)
  const series = sparkSeries(rows, ds.dateField, primary.key, 'sum', gran)

  // Trend vs prior period: compare the two halves of the time span.
  let delta = null
  if (series.length >= 4) {
    const mid = Math.floor(series.length / 2)
    const a = series.slice(0, mid).reduce((x, y) => x + y, 0)
    const b = series.slice(mid).reduce((x, y) => x + y, 0)
    if (a > 0) delta = (b - a) / a
  }

  const dim = ds.dimensions[0]
  const top = groupBy(rows, dim.key, primary.key, 'sum', {
    limit: 5,
    sort: 'value-desc',
  })

  let min = rows[0][ds.dateField]
  let max = min
  for (const r of rows) {
    const d = r[ds.dateField]
    if (d < min) min = d
    if (d > max) max = d
  }

  return {
    ds,
    accent,
    primary,
    secondary,
    total: measureTotal(rows, primary.key, 'sum'),
    secTotal: measureTotal(rows, secondary.key, 'sum'),
    records: rows.length,
    series,
    delta,
    dim,
    top,
    span: { min, max },
  }
}

function SummaryCard({ s }) {
  const setDataset = useStore((st) => st.setDataset)
  const DsIcon = Icon[s.ds.icon] || Icon.grid
  const up = s.delta != null && s.delta >= 0
  const maxVal = s.top.values[0] || 1

  return (
    <article className="ov-card" style={{ '--c': s.accent.solid }}>
      <div className="ov-card-head">
        <span className="ov-card-icon">
          <DsIcon />
        </span>
        <div className="ov-card-heading">
          <div className="ov-card-name">{s.ds.name}</div>
          <div className="ov-card-desc">{s.ds.description}</div>
        </div>
        <button className="ov-open" onClick={() => setDataset(s.ds.id)}>
          Open <Icon.chevron />
        </button>
      </div>

      <div className="ov-card-metric">
        <span className="ov-metric-value">
          {formatValue(s.total, s.primary.format, { compact: true })}
        </span>
        {s.delta != null && (
          <span className={`ov-delta ${up ? 'up' : 'down'}`}>
            {up ? <Icon.arrowUp /> : <Icon.arrowDown />}
            {formatValue(Math.abs(s.delta), 'percent')}
          </span>
        )}
        <span className="ov-metric-cap">
          total {s.primary.label.toLowerCase()}
        </span>
      </div>

      <Spark values={s.series} accent={s.accent} />

      <div className="ov-break">
        <div className="ov-break-title">Top {s.dim.label.toLowerCase()}</div>
        {s.top.labels.map((label, i) => (
          <div className="ov-bar-row" key={label}>
            <span className="ov-bar-label">{label}</span>
            <span className="ov-bar-track">
              <span
                className="ov-bar-fill"
                style={{ width: `${(s.top.values[i] / maxVal) * 100}%` }}
              />
            </span>
            <span className="ov-bar-val">
              {formatValue(s.top.values[i], s.primary.format, { compact: true })}
            </span>
          </div>
        ))}
      </div>

      <div className="ov-card-foot">
        <span>
          {formatValue(s.secTotal, 'number', { compact: true })}{' '}
          {s.secondary.label.toLowerCase()}
        </span>
        <span>{s.records.toLocaleString()} records</span>
        <span>
          {formatDateLabel(s.span.min, 'month')} – {formatDateLabel(s.span.max, 'month')}
        </span>
      </div>
    </article>
  )
}

export function Overview() {
  const boards = useStore((s) => s.boards)

  const summaries = useMemo(
    () => DATASET_LIST.map((ds, i) => summarize(ds, ACCENTS[i % ACCENTS.length])),
    []
  )

  const combined = summaries
    .filter((s) => s.primary.format === 'currency')
    .reduce((a, s) => a + s.total, 0)
  const totalRecords = summaries.reduce((a, s) => a + s.records, 0)
  const chartsBuilt = Object.values(boards).reduce(
    (a, b) => a + (b.charts?.length || 0),
    0
  )

  const chips = [
    { icon: 'grid', label: 'Dashboards', value: summaries.length },
    { icon: 'bar', label: 'Charts built', value: chartsBuilt },
    {
      icon: 'table',
      label: 'Records analyzed',
      value: totalRecords.toLocaleString(),
    },
  ]

  return (
    <div className="ov fade-in">
      {/* Distinct gradient hero — this is what sets Overview apart from a board */}
      <header className="ov-hero">
        <div className="ov-hero-glow" />
        <div className="ov-hero-main">
          <div className="ov-eyebrow">
            <Icon.pulse /> Business overview
          </div>
          <div className="ov-hero-value">
            {formatValue(combined, 'currency', { compact: true })}
          </div>
          <div className="ov-hero-sub">
            Combined revenue across all {summaries.length} dashboards
          </div>
        </div>
        <div className="ov-chips">
          {chips.map((c) => {
            const CIcon = Icon[c.icon] || Icon.grid
            return (
              <div className="ov-chip" key={c.label}>
                <span className="ov-chip-icon">
                  <CIcon />
                </span>
                <span className="ov-chip-value">{c.value}</span>
                <span className="ov-chip-label">{c.label}</span>
              </div>
            )
          })}
        </div>
      </header>

      <div className="ov-section">Your dashboards</div>
      <div className="ov-cards">
        {summaries.map((s) => (
          <SummaryCard key={s.ds.id} s={s} />
        ))}
      </div>
    </div>
  )
}
