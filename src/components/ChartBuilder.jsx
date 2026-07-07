import { useMemo, useRef, useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { DATASETS } from '../data/datasets'
import { AGG_LABELS } from '../lib/aggregate'
import { buildFigure, buildTable, suggestType } from '../lib/chartConfig'
import { applyFilters } from '../lib/aggregate'
import { PlotFigure } from './PlotFigure'
import { Icon, CHART_TYPE_META } from './icons'
import { useOutsideClick } from './useOutsideClick'

// An inline "slot" in the sentence — click to choose a value from a popover.
function Slot({ value, options, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useOutsideClick(ref, () => setOpen(false), open)
  const current = options.find((o) => o.value === value)
  return (
    <span className="slot" ref={ref} onClick={() => setOpen((o) => !o)}>
      {current ? current.label : 'choose'}
      <Icon.chevron />
      {open && (
        <div className="popover" style={{ minWidth: 180, cursor: 'default' }} onClick={(e) => e.stopPropagation()}>
          <div className="popover-scroll">
            {options.map((o) => (
              <button
                key={o.value}
                className={`opt ${o.value === value ? 'on' : ''}`}
                onClick={() => { onChange(o.value); setOpen(false) }}
              >
                <span className="check">{o.value === value && <Icon.check />}</span>
                <span>{o.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </span>
  )
}

// Auto-generate a readable title from the current spec so the user rarely types.
function autoTitle(spec, dataset) {
  const m = dataset.measures.find((x) => x.key === spec.measure)
  const dim = spec.dimension === dataset.dateField
    ? 'over time'
    : `by ${(dataset.dimensions.find((d) => d.key === spec.dimension) || {}).label}`
  return `${m ? m.label : ''} ${dim}`.trim()
}

export function ChartBuilder() {
  const datasetId = useStore((s) => s.datasetId)
  const dataset = DATASETS[datasetId]
  const editing = useStore((s) => s.editingChart)
  const closeBuilder = useStore((s) => s.closeBuilder)
  const saveChart = useStore((s) => s.saveChart)
  const theme = useStore((s) => s.theme)
  const filters = useStore((s) => s.filters)
  const dateRange = useStore((s) => s.dateRange)

  // Draft spec — start from the chart being edited, or a sensible new default.
  const [spec, setSpec] = useState(() =>
    editing || {
      title: '',
      type: 'bar',
      measure: dataset.measures[0].key,
      agg: 'sum',
      dimension: dataset.dimensions[0].key,
      series: '__none__',
      size: 'md',
      _titleTouched: false,
    }
  )

  const set = (patch) => setSpec((s) => ({ ...s, ...patch }))

  // Keep the auto-title in sync until the user types their own.
  const titleTouched = spec._titleTouched ?? Boolean(editing?.title)
  useEffect(() => {
    if (!titleTouched) set({ title: autoTitle(spec, dataset) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.measure, spec.dimension, spec.agg])

  // Options for each slot.
  const measureOpts = [
    ...dataset.measures.map((m) => ({ value: m.key, label: m.label })),
    { value: '__count__', label: 'Records' },
  ]
  const aggOpts = Object.entries(AGG_LABELS)
    .filter(([k]) => spec.measure !== '__count__' || k === 'count')
    .map(([value, label]) => ({ value, label }))
  const dimOpts = [
    { value: dataset.dateField, label: 'Time' },
    ...dataset.dimensions.map((d) => ({ value: d.key, label: d.label })),
  ]
  const seriesOpts = [
    { value: '__none__', label: 'nothing' },
    ...dataset.dimensions
      .filter((d) => d.key !== spec.dimension)
      .map((d) => ({ value: d.key, label: d.label })),
  ]

  // Live preview figure — respects the dashboard's active filters so the preview
  // matches what the card will actually show.
  const previewRows = useMemo(
    () => applyFilters(dataset.rows, filters, dataset.dateField, dateRange),
    [dataset, filters, dateRange]
  )
  const figure = useMemo(() => {
    if (spec.type === 'table') return null
    try { return buildFigure(spec, dataset, previewRows, theme) } catch { return null }
  }, [spec, dataset, previewRows, theme])
  const table = useMemo(
    () => (spec.type === 'table' ? buildTable(spec, dataset, previewRows) : null),
    [spec, dataset, previewRows]
  )

  const measureIsCount = spec.measure === '__count__'
  const seriesDisabled = spec.type === 'pie' || spec.type === 'donut' || spec.type === 'table'

  function onPickMeasure(v) {
    if (v === '__count__') set({ measure: v, agg: 'count' })
    else set({ measure: v, agg: spec.agg === 'count' ? 'sum' : spec.agg })
  }
  function onPickDimension(v) {
    // Suggest a fitting chart type when the breakdown changes (time → line).
    const suggested = suggestType(dataset, v)
    set({ dimension: v, series: spec.series === v ? '__none__' : spec.series, type: spec.type === 'bar' || spec.type === 'line' || spec.type === 'area' ? suggested : spec.type })
  }

  return (
    <div className="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) closeBuilder() }}>
      <div className="modal">
        {/* ---- config side ---- */}
        <div className="modal-config">
          <div className="modal-head">
            <h2>{editing ? 'Edit chart' : 'New chart'}</h2>
            <button className="icon-btn modal-close" onClick={closeBuilder}><Icon.x /></button>
          </div>

          {/* The sentence builder — the whole query as one plain-English line. */}
          <div className="sentence">
            Show me the{' '}
            {!measureIsCount && <Slot value={spec.agg} options={aggOpts} onChange={(v) => set({ agg: v })} />}{' '}
            <Slot value={spec.measure} options={measureOpts} onChange={onPickMeasure} />{' '}
            by{' '}
            <Slot value={spec.dimension} options={dimOpts} onChange={onPickDimension} />
            {!seriesDisabled && (
              <>
                {' '}split by{' '}
                <Slot value={spec.series} options={seriesOpts} onChange={(v) => set({ series: v })} />
              </>
            )}
            .
          </div>

          <div className="field">
            <div className="field-label">Chart type</div>
            <div className="type-grid">
              {CHART_TYPE_META.map(({ type, label, icon }) => {
                const IconEl = Icon[icon]
                return (
                  <button
                    key={type}
                    className={`type-opt ${spec.type === type ? 'on' : ''}`}
                    onClick={() => set({ type })}
                  >
                    <IconEl /> {label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="field">
            <div className="field-label">Title</div>
            <input
              className="text-input"
              value={spec.title}
              placeholder="Chart title"
              onChange={(e) => set({ title: e.target.value, _titleTouched: true })}
            />
          </div>

          <div className="field">
            <div className="field-label">Card size</div>
            <div className="seg">
              {[['sm', 'Small'], ['md', 'Medium'], ['lg', 'Wide']].map(([k, l]) => (
                <button key={k} className={spec.size === k ? 'on' : ''} onClick={() => set({ size: k })}>{l}</button>
              ))}
            </div>
          </div>

          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={closeBuilder}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => saveChart({ ...spec, title: spec.title || autoTitle(spec, dataset) })}
            >
              <Icon.check /> {editing ? 'Save changes' : 'Add to dashboard'}
            </button>
          </div>
        </div>

        {/* ---- live preview side ---- */}
        <div className="modal-preview">
          <div className="modal-preview-label">Live preview</div>
          <div className="preview-card">
            <div className="preview-title">{spec.title || autoTitle(spec, dataset)}</div>
            <div className="preview-plot">
              {spec.type === 'table'
                ? <PreviewTable table={table} />
                : figure && previewRows.length
                  ? <PlotFigure figure={figure} />
                  : <div className="empty" style={{ paddingTop: 60 }}><Icon.filter /><h3>No data</h3></div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PreviewTable({ table }) {
  if (!table) return null
  const max = Math.max(...table.rows.map((r) => r.raw), 1)
  return (
    <div className="mini-table" style={{ maxHeight: 260 }}>
      <table>
        <thead><tr>{table.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {table.rows.slice(0, 12).map((r, i) => (
            <tr key={i}>
              <td>{r.label}</td>
              <td className="barcell">{r.value}<span className="barfill" style={{ width: `${(r.raw / max) * 50}px` }} /></td>
              <td>{(r.share * 100).toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
