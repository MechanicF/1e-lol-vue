import { ViteSSG } from 'vite-ssg'
import App from './App.vue'
import './assets/main.css'

// Single route: vite-ssg prerenders '/' at build time (dist/index.html
// already contains the rendered list), then hydrates in the browser.
export const createApp = ViteSSG(
  App,
  { routes: [{ path: '/', component: App }] },
  ({ app }) => {
    // Client-only setup happens in App.vue's onMounted (locale/timezone
    // from localStorage, FX fetch, ticking clock, carousel timer) so the
    // SSR output stays deterministic.
    void app
  },
)
