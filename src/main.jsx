import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// Set the theme attribute before first paint to avoid a flash of the wrong theme.
const saved = (() => { try { return localStorage.getItem('prism.theme') } catch { return null } })()
document.documentElement.setAttribute('data-theme', saved || 'light')

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
