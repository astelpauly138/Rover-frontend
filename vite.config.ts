import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],

  // pdfjs-dist ships a real web-worker (.mjs).  If Vite pre-bundles it the
  // worker URL becomes invalid and the canvas renderer silently fails.
  // Excluding it forces Vite to let the browser resolve it at runtime via the
  // `new URL('pdfjs-dist/…', import.meta.url)` call in PdfViewer.tsx.
  optimizeDeps: {
    exclude: ['pdfjs-dist'],
  },

  server: {
    proxy: {
      // All /api/* endpoints are now served by the single FastAPI backend
      // on :5000 (project_studio router + chatbot router + catalog).
      // Project Studio fetches use VITE_API_URL directly, so this proxy is
      // strictly for any code that still uses bare /api/* paths.
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
