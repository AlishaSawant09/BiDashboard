import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Prism BI — Vite build config.
// react-plotly.js pulls in plotly.js-dist-min, which is large; we split it into
// its own chunk so the app shell loads fast and Plotly is cached independently.
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          plotly: ['plotly.js-basic-dist-min', 'react-plotly.js'],
        },
      },
    },
  },
})
