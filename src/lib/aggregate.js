// ---------------------------------------------------------------------------
// Aggregation engine
// ---------------------------------------------------------------------------
// This is the "no-SQL" core. The user expresses intent through the UI
// ("Total Revenue by Region"); this module turns that intent + the active
// filters into the arrays Plotly needs. Everything runs client-side over the
// in-memory rows — fine for the tens-of-thousands of rows a sample carries, and
// the same shape a server query would return (so it swaps out cleanly later).
// ---------------------------------------------------------------------------

// --- Filtering ---------------------------------------------------------------
// filters: { [field]: string[] }  — a row must match ALL active fields (AND),
// and be IN the selected values for each (OR within a field).
// dateRange: { from, to } ISO strings (inclusive) or null.
export function applyFilters(rows, filters, dateField, dateRange) {
  const active = Object.entries(filters || {}).filter(([, v]) => v && v.length)
  if (!active.length && !dateRange) return rows
  return rows.filter((row) => {
    for (const [field, values] of active) {
      if (!values.includes(row[field])) return false
    }
    if (dateRange && dateField) {
      const d = row[dateField]
      if (dateRange.from && d < dateRange.from) return false
      if (dateRange.to && d > dateRange.to) return false
    }
    return true
  })
}

// --- Aggregation primitives --------------------------------------------------
const AGGREGATORS = {
  sum: (vals) => vals.reduce((a, b) => a + b, 0),
  avg: (vals) => (vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0),
  count: (vals) => vals.length,
  min: (vals) => (vals.length ? Math.min(...vals) : 0),
  max: (vals) => (vals.length ? Math.max(...vals) : 0),
}

export const AGG_LABELS = {
  sum: 'Total',
  avg: 'Average',
  count: 'Count of',
  min: 'Minimum',
  max: 'Maximum',
}

export function aggregate(vals, agg) {
  return (AGGREGATORS[agg] || AGGREGATORS.sum)(vals)
}

// --- Date bucketing ----------------------------------------------------------
function bucketDate(iso, granularity) {
  if (granularity === 'month') return iso.slice(0, 7) + '-01'
  if (granularity === 'week') {
    const d = new Date(iso + 'T00:00:00Z')
    const day = d.getUTCDay()
    d.setUTCDate(d.getUTCDate() - day) // back to Sunday
    return d.toISOString().slice(0, 10)
  }
  return iso
}

// Pick a sensible time granularity so a year of data doesn't render 365 ticks.
export function autoGranularity(rows, dateField) {
  if (!rows.length) return 'day'
  let min = rows[0][dateField]
  let max = rows[0][dateField]
  for (const r of rows) {
    if (r[dateField] < min) min = r[dateField]
    if (r[dateField] > max) max = r[dateField]
  }
  const days = (new Date(max) - new Date(min)) / 86400000
  if (days > 180) return 'month'
  if (days > 45) return 'week'
  return 'day'
}

// ---------------------------------------------------------------------------
// groupBy — the main entry point used by charts.
//   rows       filtered rows
//   dimension  field to group by (a dimension key, or the date field)
//   measure    field to aggregate
//   agg        'sum' | 'avg' | 'count' | 'min' | 'max'
//   opts.isDate / opts.granularity  -> time-series bucketing + chronological sort
//   opts.limit -> keep top N categories, roll the rest into "Other"
// Returns { labels: string[], values: number[], rawKeys: string[] }
// ---------------------------------------------------------------------------
export function groupBy(rows, dimension, measure, agg, opts = {}) {
  const { isDate = false, granularity = 'day', limit = 0, sort = 'value-desc' } = opts
  const buckets = new Map()

  for (const row of rows) {
    let key = row[dimension]
    if (key == null || key === '') key = '(none)'
    if (isDate) key = bucketDate(key, granularity)
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(measure === '__count__' ? 1 : Number(row[measure]) || 0)
  }

  let entries = [...buckets.entries()].map(([key, vals]) => ({
    key,
    value: agg === 'count' ? vals.length : aggregate(vals, agg),
  }))

  if (isDate) {
    entries.sort((a, b) => (a.key < b.key ? -1 : 1)) // chronological
  } else if (sort === 'value-desc') {
    entries.sort((a, b) => b.value - a.value)
  } else if (sort === 'value-asc') {
    entries.sort((a, b) => a.value - b.value)
  } else if (sort === 'label') {
    entries.sort((a, b) => (a.key < b.key ? -1 : 1))
  }

  // Top-N + "Other" — keeps categorical charts readable (and honours the
  // dataviz rule: never invent a 9th color; fold the tail into Other).
  if (limit && !isDate && entries.length > limit) {
    const head = entries.slice(0, limit)
    const tail = entries.slice(limit)
    const otherVal = agg === 'avg'
      ? tail.reduce((a, e) => a + e.value, 0) / tail.length
      : tail.reduce((a, e) => a + e.value, 0)
    head.push({ key: 'Other', value: otherVal })
    entries = head
  }

  return {
    labels: entries.map((e) => e.key),
    values: entries.map((e) => e.value),
    rawKeys: entries.map((e) => e.key),
  }
}

// ---------------------------------------------------------------------------
// pivot — group by a primary dimension AND a secondary "series" dimension.
// Powers grouped/stacked bars and multi-line charts (the "compare by" option).
// Returns { categories: string[], series: [{ name, values: number[] }] }
// where series[i].values aligns with categories.
// ---------------------------------------------------------------------------
export function pivot(rows, dimension, series, measure, agg, opts = {}) {
  const { isDate = false, granularity = 'day', limitSeries = 6 } = opts

  // Rank categories and series by total measure so the biggest come first and
  // the long tail can be folded into "Other".
  const catTotals = new Map()
  const serTotals = new Map()
  for (const row of rows) {
    let cat = isDate ? bucketDate(row[dimension], granularity) : row[dimension]
    if (cat == null || cat === '') cat = '(none)'
    let ser = row[series]
    if (ser == null || ser === '') ser = '(none)'
    const v = measure === '__count__' ? 1 : Number(row[measure]) || 0
    catTotals.set(cat, (catTotals.get(cat) || 0) + v)
    serTotals.set(ser, (serTotals.get(ser) || 0) + v)
  }

  let categories = [...catTotals.keys()]
  if (isDate) categories.sort((a, b) => (a < b ? -1 : 1))
  else categories.sort((a, b) => catTotals.get(b) - catTotals.get(a))

  let seriesKeys = [...serTotals.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0])
  let folded = null
  if (seriesKeys.length > limitSeries) {
    folded = new Set(seriesKeys.slice(limitSeries))
    seriesKeys = [...seriesKeys.slice(0, limitSeries), 'Other']
  }

  const catIndex = new Map(categories.map((c, i) => [c, i]))
  const acc = new Map() // seriesKey -> array of {sum,count} per category
  for (const key of seriesKeys) {
    acc.set(key, categories.map(() => ({ sum: 0, count: 0 })))
  }

  for (const row of rows) {
    let cat = isDate ? bucketDate(row[dimension], granularity) : row[dimension]
    if (cat == null || cat === '') cat = '(none)'
    let ser = row[series]
    if (ser == null || ser === '') ser = '(none)'
    if (folded && folded.has(ser)) ser = 'Other'
    const ci = catIndex.get(cat)
    const cell = acc.get(ser)?.[ci]
    if (!cell) continue
    cell.sum += measure === '__count__' ? 1 : Number(row[measure]) || 0
    cell.count += 1
  }

  const seriesOut = seriesKeys.map((name) => ({
    name,
    values: acc.get(name).map((cell) => {
      if (agg === 'count') return cell.count
      if (agg === 'avg') return cell.count ? cell.sum / cell.count : 0
      return cell.sum
    }),
  }))

  return { categories, series: seriesOut }
}

// Distinct values for a dimension — powers filter dropdowns.
export function distinctValues(rows, field) {
  const set = new Set()
  for (const r of rows) set.add(r[field])
  return [...set].sort()
}

// Simple KPI: total (or avg) of a measure over the given rows.
export function measureTotal(rows, measure, agg = 'sum') {
  const vals = rows.map((r) => Number(r[measure]) || 0)
  return aggregate(vals, agg)
}

// A small time series for KPI sparklines (value per bucket).
export function sparkSeries(rows, dateField, measure, agg, granularity) {
  const { values } = groupBy(rows, dateField, measure, agg, { isDate: true, granularity })
  return values
}
