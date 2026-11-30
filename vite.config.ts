import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // GitHub Pages serves this project from /maternal-care-prototype/, not
  // the domain root — local dev and the Docker image still use "/".
  base: process.env.GITHUB_PAGES === "true" ? "/maternal-care-prototype/" : "/",
})
