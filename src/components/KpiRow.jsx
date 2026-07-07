import { useMemo } from 'react'
import { useStore } from '../store/useStore'
import { DATASETS } from '../data/datasets'
import { AGG_LABELS, measureTotal, sparkSeries } from '../lib/aggregate'
import { autoGranularity } from '../lib/aggregate'
import { formatValue } from '../lib/format'
import { Icon } from './icons'

// A tiny inline-SVG sparkline. Not Plotly — KPIs should be instant and cheap,
// and a sparkline is decoration, not an interactive chart.
function Sparkline({ values, accent = 'var(--brand-500)' }) {
  if (!values || values.length < 2) return null
  const w = 116, h = 46, pad = 3
  const max = Math.max(...values), min = Math.min(...values)
  const span = max - min || 1
  const step = (w - pad * 2) / (values.length - 1)
  const pts = values.map((v, i) => [pad + i * step, h - pad - ((v - min) / span) * (h - pad * 2)])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${h} L${pts[0][0].toFixed(1)} ${h} Z`
  const gid = `spg-${accent.replace(/[^a-z0-9]/gi, '')}`
  const last = pts[pts.length - 1]
  return (
    <svg className="kpi-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="2.4" fill={accent} />
    </svg>
  )
}

// Each KPI gets an accent + icon so the row reads as four distinct signals, not
// four grey boxes. Accents are drawn from the brand/validated palette.
// Pink ↔ blue accents so the KPI row matches the charts and the overview.
const KPI_ACCENTS = [
  { color: '#6d8bff', tint: 'rgba(109,139,255,0.14)', icon: 'dollar' },
  { color: '#e968c4', tint: 'rgba(233,104,196,0.14)', icon: 'target' },
  { color: '#a855f7', tint: 'rgba(168,85,247,0.13)', icon: 'gauge' },
  { color: '#3b82f6', tint: 'rgba(59,130,246,0.13)', icon: 'layers' },
]

function Kpi({ kpi, rows, dataset, index }) {
  const measure = dataset.measures.find((m) => m.key === kpi.measure)
  const accent = KPI_ACCENTS[index % KPI_ACCENTS.length]
  const AccentIcon = Icon[accent.icon]
  const { value, delta, spark } = useMemo(() => {
    const val = measureTotal(rows, kpi.measure, kpi.agg)
    const gran = autoGranularity(rows, dataset.dateField)
    const series = sparkSeries(rows, dataset.dateField, kpi.measure, kpi.agg, gran)
    // Trend vs previous period: compare the two halves of the visible span.
    let d = null
    if (series.length >= 4) {
      const mid = Math.floor(series.length / 2)
      const first = series.slice(0, mid).reduce((a, b) => a + b, 0)
      const second = series.slice(mid).reduce((a, b) => a + b, 0)
      if (first > 0) d = (second - first) / first
    }
    return { value: val, delta: d, spark: series }
  }, [rows, kpi, dataset])

  const up = delta != null && delta >= 0
  return (
    <div className="kpi" style={{ '--accent': accent.color, '--accent-tint': accent.tint }}>
      <span className="kpi-bar" />
      <div className="kpi-top">
        <span className="kpi-chip"><AccentIcon /></span>
        <span className="kpi-label">{kpi.label}</span>
      </div>
      <div className="kpi-value">{formatValue(value, measure?.format, { compact: value >= 1e6 })}</div>
      {delta != null && (
        <div className={`kpi-delta ${up ? 'up' : 'down'}`}>
          <span className="kpi-pill">{up ? <Icon.arrowUp /> : <Icon.arrowDown />}{formatValue(Math.abs(delta), 'percent')}</span>
          <span className="muted">vs. prior period</span>
        </div>
      )}
      <Sparkline values={spark} accent={accent.color} />
    </div>
  )
}

export function KpiRow({ rows }) {
  const datasetId = useStore((s) => s.datasetId)
  const dataset = DATASETS[datasetId]
  const kpis = useStore((s) => s.boards[datasetId].kpis)
  return (
    <div className="kpi-row">
      {kpis.map((kpi, i) => (
        <Kpi key={kpi.id} kpi={kpi} rows={rows} dataset={dataset} index={i} />
      ))}
    </div>
  )
}
