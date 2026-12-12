import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Single-page SSG: vite-ssg prerenders '/' at build time so dist/index.html
// already contains the rendered game list (SEO + crawlers), then hydrates
// into the interactive Vue app in the browser.
export default defineConfig({
  plugins: [vue()],
})
