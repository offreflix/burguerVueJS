import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { initTheme } from './composables/useTheme'
import { services } from './services/container'
import { useSessionStore } from './stores/session'
import './assets/styles.css'

initTheme()

const app = createApp(App)
app.config.errorHandler = (err, _instance, info) => services.errors.captureException(err, { info })

const pinia = createPinia()
app.use(pinia).use(router)
void useSessionStore(pinia).init()
app.mount('#app')
