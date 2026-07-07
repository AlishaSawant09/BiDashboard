import { useMemo, useRef, useState } from 'react'
import { useStore } from '../store/useStore'
import { buildFigure, buildTable } from '../lib/chartConfig'
import { AGG_LABELS } from '../lib/aggregate'
import { PlotFigure } from './PlotFigure'
import { Icon } from './icons'
import { useOutsideClick } from './useOutsideClick'

// Human sub-line describing the chart's query, e.g. "Total Revenue by Region".
function describe(spec, dataset) {
  const m = spec.measure === '__count__'
    ? { label: 'records' }
    : dataset.measures.find((x) => x.key === spec.measure) || { label: spec.measure }
  const dimLabel = spec.dimension === dataset.dateField
    ? 'over time'
    : `by ${(dataset.dimensions.find((d) => d.key === spec.dimension) || { label: spec.dimension }).label.toLowerCase()}`
  const agg = (AGG_LABELS[spec.agg] || '').toLowerCase()
  let s = `${agg} ${m.label.toLowerCase()} ${dimLabel}`
  if (spec.series && spec.series !== '__none__') {
    const sd = dataset.dimensions.find((d) => d.key === spec.series)
    if (sd) s += `, split by ${sd.label.toLowerCase()}`
  }
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function CardMenu({ spec }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useOutsideClick(ref, () => setOpen(false), open)
  const openBuilder = useStore((s) => s.openBuilder)
  const removeChart = useStore((s) => s.removeChart)
  const resizeChart = useStore((s) => s.resizeChart)

  const sizes = [
    { key: 'sm', label: 'Small' },
    { key: 'md', label: 'Medium' },
    { key: 'lg', label: 'Wide' },
  ]

  return (
    <div className="card-menu" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label="Chart options">
        <Icon.dots />
      </button>
      {open && (
        <div className="menu">
          <button onClick={() => { openBuilder(spec); setOpen(false) }}><Icon.edit /> Edit chart</button>
          <div className="menu-sep" />
          {sizes.map((sz) => (
            <button key={sz.key} onClick={() => { resizeChart(spec.id, sz.key); setOpen(false) }}>
              <Icon.resize /> {sz.label}{spec.size === sz.key ? ' ✓' : ''}
            </button>
          ))}
          <div className="menu-sep" />
          <button className="danger" onClick={() => removeChart(spec.id)}><Icon.trash /> Remove</button>
        </div>
      )}
    </div>
  )
}

// Table renderer (the accessible, non-chart view).
function TableView({ table }) {
  const max = Math.max(...table.rows.map((r) => r.raw), 1)
  return (
    <div className="mini-table">
      <table>
        <thead>
          <tr>{table.columns.map((c) => <th key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i}>
              <td>{r.label}</td>
              <td className="barcell">
                {r.value}
                <span className="barfill" style={{ width: `${(r.raw / max) * 60}px` }} />
              </td>
              <td>{(r.share * 100).toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ChartCard({ spec, dataset, rows }) {
  const theme = useStore((s) => s.theme)

  const figure = useMemo(() => {
    if (spec.type === 'table') return null
    return buildFigure(spec, dataset, rows, theme)
  }, [spec, dataset, rows, theme])

  const table = useMemo(() => {
    if (spec.type !== 'table') return null
    return buildTable(spec, dataset, rows)
  }, [spec, dataset, rows])

  const empty = rows.length === 0

  return (
    <div className={`card size-${spec.size || 'md'}`}>
      <div className="card-head">
        <div>
          <div className="card-title">{spec.title}</div>
          <div className="card-subtitle">{describe(spec, dataset)}</div>
        </div>
        <CardMenu spec={spec} />
      </div>
      <div className="card-body">
        {empty ? (
          <div className="empty" style={{ padding: '40px 20px' }}>
            <Icon.filter />
            <h3>No data</h3>
            <p>No records match the current filters.</p>
          </div>
        ) : spec.type === 'table' ? (
          <TableView table={table} />
        ) : (
          <PlotFigure figure={figure} />
        )}
      </div>
    </div>
  )
}
