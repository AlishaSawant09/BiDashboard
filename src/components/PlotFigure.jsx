// Thin wrapper around react-plotly.js.
// We build the Plot component from the *minified dist* bundle via the factory so
// we don't pull Plotly's full source graph into our chunks. The component is
// memoised on its figure so a filter change that doesn't touch this chart's data
// won't force a Plotly re-render.
import { memo, useMemo } from 'react'
import createPlotlyComponent from 'react-plotly.js/factory'
// The `basic` distribution ships only scatter/bar/pie traces — exactly the ones
// Prism renders — for ~1/5 the bytes of the full plotly bundle. A deliberate
// cost/perf tradeoff: smaller download, faster first paint, same charts.
import Plotly from 'plotly.js-basic-dist-min'

const Plot = createPlotlyComponent(Plotly)

function PlotFigureImpl({ figure }) {
  const style = useMemo(() => ({ width: '100%', height: '100%' }), [])
  return (
    <Plot
      data={figure.data}
      layout={figure.layout}
      config={figure.config}
      style={style}
      useResizeHandler
    />
  )
}

// Re-render only when the underlying figure object identity changes.
export const PlotFigure = memo(PlotFigureImpl, (a, b) => a.figure === b.figure)
