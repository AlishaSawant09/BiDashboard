import { useEffect } from 'react'
import { useStore } from './store/useStore'
import { DATASETS } from './data/datasets'
import { Sidebar } from './components/Sidebar'
import { Dashboard } from './components/Dashboard'
import { Overview } from './components/Overview'
import { ChartBuilder } from './components/ChartBuilder'
import { Icon } from './components/icons'

function Topbar() {
  const datasetId = useStore((s) => s.datasetId)
  const dataset = DATASETS[datasetId]
  const openBuilder = useStore((s) => s.openBuilder)
  const resetBoard = useStore((s) => s.resetBoard)

  return (
    <div className="topbar">
      <div>
        <h1>{dataset.name}</h1>
        <div className="sub">Explore your data — no code, no SQL. Just ask a question.</div>
      </div>
      <div className="topbar-actions">
        <button className="btn btn-ghost" onClick={resetBoard} title="Restore the default charts">
          <Icon.reset /> Reset
        </button>
        <button className="btn btn-primary" onClick={() => openBuilder(null)}>
          <Icon.plus /> New chart
        </button>
      </div>
    </div>
  )
}

export default function App() {
  const theme = useStore((s) => s.theme)
  const builderOpen = useStore((s) => s.builderOpen)
  const view = useStore((s) => s.view)

  const openBuilder = useStore((s) => s.openBuilder)

  // Reflect theme on <html> so CSS tokens swap.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // Deep link: visiting #new opens the chart builder straight away — handy for
  // "add a chart" links shared between teammates.
  useEffect(() => {
    if (window.location.hash === '#new') openBuilder(null)
  }, [openBuilder])

  return (
    <div className="app">
      <Sidebar />
      <div className="main">
        {view === 'overview' ? (
          <Overview />
        ) : (
          <>
            <Topbar />
            <Dashboard />
          </>
        )}
      </div>
      {builderOpen && <ChartBuilder />}
    </div>
  )
}
