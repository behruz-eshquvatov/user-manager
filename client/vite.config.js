import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  server: {
    proxy: { "/api": { target: process.env.API_PROXY_TARGET || "http://localhost:3000", changeOrigin: true } },
  },
  plugins: [
    react(),
    tailwindcss(),
  ],
})
