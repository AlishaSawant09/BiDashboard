import { useStore } from '../store/useStore'
import { DATASET_LIST } from '../data/datasets'
import { Icon } from './icons'

export function Sidebar() {
  const datasetId = useStore((s) => s.datasetId)
  const setDataset = useStore((s) => s.setDataset)
  const view = useStore((s) => s.view)
  const setView = useStore((s) => s.setView)
  const theme = useStore((s) => s.theme)
  const toggleTheme = useStore((s) => s.toggleTheme)
  const boards = useStore((s) => s.boards)

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Icon.prism /></div>
        <div>
          <div className="brand-name">Prism</div>
          <div className="brand-sub">See your business clearly</div>
        </div>
      </div>

      <div className="nav-label">Views</div>
      <button
        className={`nav-item ${view === 'overview' ? 'active' : ''}`}
        onClick={() => setView('overview')}
      >
        <Icon.grid />
        <span>Overview</span>
      </button>

      <div className="nav-label">Dashboards</div>
      {DATASET_LIST.map((ds) => {
        const DsIcon = Icon[ds.icon] || Icon.grid
        const count = boards[ds.id]?.charts.length || 0
        const active = view === 'dashboard' && datasetId === ds.id
        return (
          <button
            key={ds.id}
            className={`nav-item ${active ? 'active' : ''}`}
            onClick={() => setDataset(ds.id)}
          >
            <DsIcon />
            <span>{ds.name}</span>
            <span className="nav-meta">{count}</span>
          </button>
        )
      })}

      <div className="sidebar-foot">
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'light' ? <Icon.moon /> : <Icon.sun />}
          <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
        </button>
      </div>
    </aside>
  )
}
