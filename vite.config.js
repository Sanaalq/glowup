import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  // preview-only: lets a tunnel hostname reach the local preview server
  preview: { allowedHosts: true },
})
