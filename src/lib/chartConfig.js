// ---------------------------------------------------------------------------
// chartConfig — translate a saved chart spec + filtered rows into a Plotly
// figure ({ data, layout, config }). All chart rendering in the app flows
// through here, so styling stays consistent and the design rules live in one
// place.
//
// A chart spec (see store) looks like:
//   { id, title, type, measure, agg, dimension, series?, size }
//   type ∈ bar | hbar | line | area | pie | donut | table
// ---------------------------------------------------------------------------
import { groupBy, pivot, autoGranularity } from './aggregate'
import { CATEGORICAL, SEQUENTIAL_BLUE, CHROME } from './palette'
import { formatValue, formatDateLabel } from './format'

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

// ---------------------------------------------------------------------------
// Chart spectrum — a cool sweep: teal → cyan → sky → blue. Single-series charts
// sweep across this instead of sitting on one flat blue, so a bar/area chart
// reads as vibrant and cohesive. (Multi-series & pie still use the categorical
// palette, where distinct hues carry meaning.)
// ---------------------------------------------------------------------------
const SPECTRUM = {
  light: ['#0d9488', '#0891b2', '#0284c7', '#2563eb'],
  dark: ['#2dd4bf', '#22d3ee', '#38bdf8', '#60a5fa'],
}

const hexToRgb = (h) => {
  const s = h.replace('#', '')
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]
}
const rgbToHex = (r, g, b) =>
  '#' + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')

// Sample the spectrum at t ∈ [0,1] (piecewise-linear across the stops).
function spectrumAt(t, mode = 'light') {
  const stops = SPECTRUM[mode] || SPECTRUM.light
  if (stops.length === 1) return stops[0]
  const seg = Math.max(0, Math.min(1, t)) * (stops.length - 1)
  const i = Math.min(Math.floor(seg), stops.length - 2)
  const f = seg - i
  const [r1, g1, b1] = hexToRgb(stops[i])
  const [r2, g2, b2] = hexToRgb(stops[i + 1])
  return rgbToHex(r1 + (r2 - r1) * f, g1 + (g2 - g1) * f, b1 + (b2 - b1) * f)
}

function measureMeta(dataset, key) {
  if (key === '__count__') return { key: '__count__', label: 'Records', format: 'number' }
  return dataset.measures.find((m) => m.key === key) || { key, label: key, format: 'number' }
}

function dimMeta(dataset, key) {
  if (key === dataset.dateField) return { key, label: 'Date', isDate: true }
  const d = dataset.dimensions.find((x) => x.key === key)
  return { key, label: d ? d.label : key, isDate: false }
}

// Shared layout scaffolding — recessive axes, generous margins, theme-aware.
function baseLayout(mode) {
  const c = CHROME[mode]
  return {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { family: FONT, color: c.textSecondary, size: 12 },
    margin: { l: 56, r: 18, t: 8, b: 40 },
    hoverlabel: {
      bgcolor: mode === 'dark' ? '#23232a' : '#ffffff',
      bordercolor: mode === 'dark' ? '#3a3a42' : '#e8e7e1',
      font: { family: FONT, color: c.textPrimary, size: 12.5 },
      align: 'left',
    },
    showlegend: false,
    legend: {
      orientation: 'h',
      y: -0.2,
      x: 0,
      font: { color: c.textSecondary, size: 11.5 },
      itemsizing: 'constant',
    },
    dragmode: false,
    barcornerradius: 8,
  }
}

// Value axis — the numeric one. Faint *dotted horizontal* gridlines only; no
// spine, no ticks. This is what makes a chart read as "designed" not "default".
function valueAxis(mode, { currency = false } = {}) {
  const c = CHROME[mode]
  return {
    gridcolor: c.gridline,
    griddash: 'dot',
    showline: false,
    zeroline: false,
    ticks: '',
    nticks: 6,
    tickfont: { color: c.muted, size: 11 },
    tickformat: currency ? '$,.2s' : ',.2s',
    rangemode: 'tozero',
    automargin: true,
  }
}

// Category / time axis — a clean baseline, no gridlines, no ticks.
function catAxis(mode, { isDate = false } = {}) {
  const c = CHROME[mode]
  return {
    type: 'category',
    showgrid: false,
    showline: false,
    zeroline: false,
    ticks: '',
    tickfont: { color: c.muted, size: 11 },
    automargin: true,
  }
}

const CONFIG = { displayModeBar: false, responsive: true }

// Build hover template strings that respect the measure's format.
function hoverFmt(format) {
  if (format === 'currency') return '$%{value:,.0f}'
  return '%{value:,.0f}'
}

export function buildFigure(spec, dataset, rows, mode = 'light') {
  const measure = measureMeta(dataset, spec.measure)
  const dim = dimMeta(dataset, spec.dimension)
  const agg = spec.agg || 'sum'
  const palette = CATEGORICAL[mode]
  const c = CHROME[mode]
  const granularity = dim.isDate ? autoGranularity(rows, dataset.dateField) : 'day'
  const hasSeries = spec.series && spec.series !== '__none__' && spec.type !== 'pie' && spec.type !== 'donut'

  const layout = baseLayout(mode)

  // --- PIE / DONUT -----------------------------------------------------------
  if (spec.type === 'pie' || spec.type === 'donut') {
    const { labels, values } = groupBy(rows, dim.key, measure.key, agg, {
      isDate: false,
      limit: 8,
    })
    const isDonut = spec.type === 'donut'
    const total = values.reduce((a, b) => a + b, 0)
    const data = [
      {
        type: 'pie',
        labels,
        values,
        hole: isDonut ? 0.68 : 0,
        marker: {
          colors: labels.map((_, i) => palette[i % palette.length]),
          // A surface-colored ring between slices reads as a crisp 2px gap.
          line: { color: c.surface, width: 3 },
        },
        textposition: 'outside',
        textinfo: 'label+percent',
        texttemplate: '<b>%{label}</b><br>%{percent}',
        outsidetextfont: { color: c.textSecondary, size: 11, family: FONT },
        hovertemplate: `<b>%{label}</b><br>${measure.format === 'currency' ? '$%{value:,.0f}' : '%{value:,.0f}'} · %{percent}<extra></extra>`,
        sort: true,
        direction: 'clockwise',
        rotation: 0,
      },
    ]
    layout.margin = { l: 16, r: 16, t: 22, b: 22 }
    // Donut center: the headline total, so the ring has a focal point.
    if (isDonut) {
      layout.annotations = [
        {
          text: `<span style="font-size:23px;font-weight:700;color:${c.textPrimary}">${formatValue(total, measure.format, { compact: true })}</span><br><span style="font-size:11px;color:${c.muted}">${measure.label}</span>`,
          showarrow: false,
          font: { family: FONT, color: c.textPrimary },
          x: 0.5, y: 0.5, xref: 'paper', yref: 'paper',
        },
      ]
    }
    return { data, layout, config: CONFIG }
  }

  // --- MULTI-SERIES (grouped/stacked bar, multi-line, stacked area) ----------
  if (hasSeries) {
    const { categories, series } = pivot(rows, dim.key, spec.series, measure.key, agg, {
      isDate: dim.isDate,
      granularity,
      limitSeries: 6,
    })
    const xLabels = dim.isDate ? categories.map((k) => formatDateLabel(k, granularity)) : categories

    const isLine = spec.type === 'line' || spec.type === 'area'
    const data = series.map((s, i) => {
      const color = palette[i % palette.length]
      if (isLine) {
        return {
          type: 'scatter',
          mode: 'lines',
          name: s.name,
          x: xLabels,
          y: s.values,
          line: { color, width: 2, shape: 'spline', smoothing: 0.5 },
          stackgroup: spec.type === 'area' ? 'one' : undefined,
          fillcolor: spec.type === 'area' ? hexA(color, 0.5) : undefined,
          hovertemplate: `%{x} · ${s.name}<br>${hoverFmt(measure.format)}<extra></extra>`,
        }
      }
      return {
        type: 'bar',
        name: s.name,
        x: xLabels,
        y: s.values,
        // 1.5px surface line between stacked segments = a clean seam.
        marker: { color, line: { color: c.surface, width: 1.5 } },
        hovertemplate: `%{x} · ${s.name}<br>${hoverFmt(measure.format)}<extra></extra>`,
      }
    })

    layout.showlegend = true
    layout.barmode = 'stack'
    layout.bargap = 0.34
    layout.xaxis = { ...catAxis(mode, { isDate: dim.isDate }), tickangle: xLabels.length > 8 ? -35 : 0 }
    layout.yaxis = valueAxis(mode, { currency: measure.format === 'currency' })
    return { data, layout, config: CONFIG }
  }

  // --- SINGLE-SERIES bar / hbar / line / area --------------------------------
  const { labels, values } = groupBy(rows, dim.key, measure.key, agg, {
    isDate: dim.isDate,
    granularity,
    limit: dim.isDate ? 0 : 12,
  })
  const xLabels = dim.isDate ? labels.map((k) => formatDateLabel(k, granularity)) : labels
  const accent = SPECTRUM[mode][0] // indigo — anchor for line/area

  if (spec.type === 'line' || spec.type === 'area') {
    const isArea = spec.type === 'area'
    const data = [
      {
        type: 'scatter',
        mode: 'lines',
        x: xLabels,
        y: values,
        line: { color: accent, width: 3, shape: 'spline', smoothing: 0.4 },
        fill: isArea ? 'tozeroy' : undefined,
        // Two-hue vertical gradient — violet near the line fading through indigo
        // to the baseline. Gives the hero area chart real depth and colour.
        fillgradient: isArea
          ? {
              type: 'vertical',
              colorscale: [
                [0, hexA(SPECTRUM[mode][0], 0.015)],
                [0.55, hexA(SPECTRUM[mode][1], 0.16)],
                [1, hexA(SPECTRUM[mode][1], 0.42)],
              ],
            }
          : undefined,
        fillcolor: isArea ? hexA(accent, 0.12) : undefined,
        hovertemplate: `%{x}<br>${measure.label}: ${hoverFmt(measure.format)}<extra></extra>`,
      },
    ]
    layout.xaxis = { ...catAxis(mode, { isDate: dim.isDate }), tickangle: xLabels.length > 12 ? -35 : 0 }
    layout.yaxis = valueAxis(mode, { currency: measure.format === 'currency' })
    return { data, layout, config: CONFIG }
  }

  // bar (vertical) or hbar (horizontal)
  const horizontal = spec.type === 'hbar'
  const cur = measure.format === 'currency'
  // For hbar, reverse so the largest category sits at the top of the axis.
  const barData = horizontal
    ? { orientation: 'h', x: [...values].reverse(), y: [...xLabels].reverse() }
    : { orientation: 'v', x: xLabels, y: values }
  // Sweep each bar across the brand spectrum by position.
  const n = xLabels.length
  const barColors = xLabels.map((_, i) => spectrumAt(n <= 1 ? 0 : i / (n - 1), mode))
  const data = [
    {
      type: 'bar',
      ...barData,
      marker: { color: horizontal ? [...barColors].reverse() : barColors, line: { width: 0 } },
      // Direct value labels at the end of each bar — a business user reads the
      // number without hunting across to the axis.
      text: (horizontal ? [...values].reverse() : values),
      texttemplate: cur ? '%{text:$,.2s}' : '%{text:,.2s}',
      textposition: 'outside',
      textfont: { color: c.textSecondary, size: 11, family: FONT },
      cliponaxis: false,
      hovertemplate: horizontal
        ? `%{y}<br>${measure.label}: ${cur ? '$%{x:,.0f}' : '%{x:,.0f}'}<extra></extra>`
        : `%{x}<br>${measure.label}: ${cur ? '$%{y:,.0f}' : '%{y:,.0f}'}<extra></extra>`,
    },
  ]
  layout.bargap = 0.42
  if (horizontal) {
    layout.xaxis = { ...valueAxis(mode, { currency: cur }), showticklabels: false }
    layout.yaxis = catAxis(mode)
    layout.margin = { l: 8, r: 44, t: 10, b: 20 }
  } else {
    layout.xaxis = { ...catAxis(mode), tickangle: xLabels.length > 8 ? -35 : 0 }
    layout.yaxis = valueAxis(mode, { currency: cur })
    layout.margin = { l: 52, r: 18, t: 20, b: 40 }
  }
  return { data, layout, config: CONFIG }
}

// For the table view — return rows/columns rather than a Plotly figure.
export function buildTable(spec, dataset, rows) {
  const measure = measureMeta(dataset, spec.measure)
  const dim = dimMeta(dataset, spec.dimension)
  const agg = spec.agg || 'sum'
  const { labels, values } = groupBy(rows, dim.key, measure.key, agg, {
    isDate: dim.isDate,
    granularity: dim.isDate ? autoGranularity(rows, dataset.dateField) : 'day',
    limit: 0,
    sort: dim.isDate ? 'date' : 'value-desc',
  })
  const total = values.reduce((a, b) => a + b, 0)
  return {
    columns: [dim.label, measure.label, 'Share'],
    rows: labels.map((label, i) => ({
      label: dim.isDate ? formatDateLabel(labels[i], 'day') : label,
      value: formatValue(values[i], measure.format),
      raw: values[i],
      share: total ? values[i] / total : 0,
    })),
    format: measure.format,
  }
}

// Hex + alpha helper (Plotly wants rgba for translucent fills).
function hexA(hex, alpha) {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

// Suggest a chart type from the shape of the request (used by the builder to
// pre-select a sensible default the moment the user picks a breakdown).
export function suggestType(dataset, dimensionKey) {
  if (dimensionKey === dataset.dateField) return 'line'
  return 'bar'
}
