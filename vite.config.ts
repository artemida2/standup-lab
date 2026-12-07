import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' — чтобы сборка работала и на GitHub Pages (/standup-lab/), и локально
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // three.js грузится отдельным чанком только на Главной, после первой отрисовки
  build: { chunkSizeWarningLimit: 700 },
})
