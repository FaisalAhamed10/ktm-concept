import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ base: process.env.GH_PAGES ? '/ktm-concept/' : '/', plugins: [react()], server: { port: 5320 }, preview: { port: 5321 } })
