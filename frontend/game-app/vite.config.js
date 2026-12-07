import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Always port 5173: the static website links to http://localhost:5173/login?lang=...
  // strictPort: if 5173 is busy Vite stops, instead of moving to another port (the links would break)
  server: {
    port: 5173,
    strictPort: true,
    fs: {
      // The styles use frontend/shared (outside this folder): Vite must be allowed to read it
      allow: ['..'],
    },
  },
  preview: {
    port: 5173,
    strictPort: true,
  },
})
