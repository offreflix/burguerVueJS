import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { initTheme } from './composables/useTheme'
import { useSessionStore } from './stores/session'
import './assets/styles.css'
import { setupObservability } from './features/launch/observability/setup'
import {
  registerServiceWorker,
  unregisterServiceWorkersInDev,
} from './features/launch/pwa/register'

initTheme()

const app = createApp(App)

const pinia = createPinia()
app.use(pinia).use(router)
setupObservability(app, router)
void useSessionStore(pinia).init()
app.mount('#app')

registerServiceWorker()
unregisterServiceWorkersInDev()
