import { useMemo, useRef, useState } from 'react'
import { useStore } from '../store/useStore'
import { DATASETS } from '../data/datasets'
import { Icon } from './icons'
import { useOutsideClick } from './useOutsideClick'
import { formatValue } from '../lib/format'

// A single dimension filter — a pill that opens a searchable checkbox list.
function FilterPill({ dataset, dim }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef(null)
  useOutsideClick(ref, () => setOpen(false), open)

  const filters = useStore((s) => s.filters)
  const toggleFilter = useStore((s) => s.toggleFilter)
  const clearFilterField = useStore((s) => s.clearFilterField)
  const selected = filters[dim.key] || []

  // Distinct values + record counts, computed once per dataset/dimension.
  const values = useMemo(() => {
    const counts = new Map()
    for (const r of dataset.rows) counts.set(r[dim.key], (counts.get(r[dim.key]) || 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count }))
  }, [dataset, dim.key])

  const shown = values.filter((v) => String(v.value).toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="filter-pill-wrap" style={{ position: 'relative' }} ref={ref}>
      <button
        className={`filter-pill ${selected.length ? 'has-value' : ''}`}
        onClick={() => setOpen((o) => !o)}
      >
        {dim.label}
        {selected.length > 0 && <span className="count">{selected.length}</span>}
        <Icon.chevron />
      </button>
      {open && (
        <div className="popover">
          <input
            className="popover-search"
            placeholder={`Search ${dim.label.toLowerCase()}…`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
          />
          <div className="popover-scroll">
            {shown.map(({ value, count }) => {
              const on = selected.includes(value)
              return (
                <button key={value} className={`opt ${on ? 'on' : ''}`} onClick={() => toggleFilter(dim.key, value)}>
                  <span className="check">{on && <Icon.check />}</span>
                  <span>{value}</span>
                  <span className="opt-val">{formatValue(count, 'number', { compact: true })}</span>
                </button>
              )
            })}
            {!shown.length && <div style={{ padding: 12, fontSize: 12.5, color: 'var(--ink-3)' }}>No matches</div>}
          </div>
          {selected.length > 0 && (
            <button className="opt" style={{ color: 'var(--bad)', justifyContent: 'center' }} onClick={() => clearFilterField(dim.key)}>
              Clear {dim.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// Date-range presets — the business-user way to pick "this quarter" without a calendar.
function DateRangePill({ dataset }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useOutsideClick(ref, () => setOpen(false), open)
  const dateRange = useStore((s) => s.dateRange)
  const setDateRange = useStore((s) => s.setDateRange)

  // Data bounds define what presets make sense.
  const bounds = useMemo(() => {
    let min = dataset.rows[0][dataset.dateField]
    let max = min
    for (const r of dataset.rows) {
      const d = r[dataset.dateField]
      if (d < min) min = d
      if (d > max) max = d
    }
    return { min, max }
  }, [dataset])

  const presets = useMemo(() => {
    const max = new Date(bounds.max + 'T00:00:00Z')
    const iso = (d) => d.toISOString().slice(0, 10)
    const back = (days) => { const d = new Date(max); d.setUTCDate(d.getUTCDate() - days); return iso(d) }
    return [
      { label: 'All time', range: null },
      { label: 'Last 30 days', range: { from: back(29), to: bounds.max } },
      { label: 'Last 90 days', range: { from: back(89), to: bounds.max } },
      { label: 'Last 6 months', range: { from: back(182), to: bounds.max } },
    ]
  }, [bounds])

  const label = dateRange ? 'Custom range' : 'All time'
  const activeLabel = presets.find((p) =>
    (p.range === null && dateRange === null) ||
    (p.range && dateRange && p.range.from === dateRange.from && p.range.to === dateRange.to)
  )?.label || label

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className={`filter-pill ${dateRange ? 'has-value' : ''}`} onClick={() => setOpen((o) => !o)}>
        {activeLabel}
        <Icon.chevron />
      </button>
      {open && (
        <div className="popover" style={{ minWidth: 180 }}>
          {presets.map((p) => {
            const on = (p.range === null && dateRange === null) ||
              (p.range && dateRange && p.range.from === dateRange.from && p.range.to === dateRange.to)
            return (
              <button key={p.label} className={`opt ${on ? 'on' : ''}`} onClick={() => { setDateRange(p.range); setOpen(false) }}>
                <span className="check">{on && <Icon.check />}</span>
                <span>{p.label}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function FilterBar() {
  const datasetId = useStore((s) => s.datasetId)
  const dataset = DATASETS[datasetId]
  const filters = useStore((s) => s.filters)
  const dateRange = useStore((s) => s.dateRange)
  const clearAll = useStore((s) => s.clearAllFilters)
  const activeCount = Object.keys(filters).length + (dateRange ? 1 : 0)

  return (
    <div className="filterbar">
      <span className="filterbar-label"><Icon.filter /> Filters</span>
      <DateRangePill dataset={dataset} />
      {dataset.dimensions.map((dim) => (
        <FilterPill key={dim.key} dataset={dataset} dim={dim} />
      ))}
      {activeCount > 0 && (
        <button className="filter-clear" onClick={clearAll}>Clear all</button>
      )}
    </div>
  )
}
