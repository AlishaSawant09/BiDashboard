import { useMemo } from 'react'
import { useStore } from '../store/useStore'
import { DATASETS } from '../data/datasets'
import { applyFilters } from '../lib/aggregate'
import { FilterBar } from './FilterBar'
import { KpiRow } from './KpiRow'
import { ChartCard } from './ChartCard'
import { Icon } from './icons'

export function Dashboard() {
  const datasetId = useStore((s) => s.datasetId)
  const dataset = DATASETS[datasetId]
  const charts = useStore((s) => s.boards[datasetId].charts)
  const filters = useStore((s) => s.filters)
  const dateRange = useStore((s) => s.dateRange)
  const openBuilder = useStore((s) => s.openBuilder)

  // The single most important derivation in the app: the filtered row set that
  // every KPI and chart reads from. Computed once here and passed down, so a
  // filter change recomputes filtering exactly once (not once per chart).
  const rows = useMemo(
    () => applyFilters(dataset.rows, filters, dataset.dateField, dateRange),
    [dataset, filters, dateRange]
  )

  return (
    <div className="canvas fade-in" key={datasetId}>
      <div className="hint-bar">
        <Icon.info />
        {dataset.description} · Showing {rows.length.toLocaleString()} of {dataset.rows.length.toLocaleString()} records.
      </div>

      <FilterBar />
      <KpiRow rows={rows} />

      <div className="grid">
        {charts.map((spec) => (
          <ChartCard key={spec.id} spec={spec} dataset={dataset} rows={rows} />
        ))}
        <button className="add-tile" onClick={() => openBuilder(null)}>
          <span className="plus"><Icon.plus /></span>
          <span>Add a chart</span>
        </button>
      </div>
    </div>
  )
}
