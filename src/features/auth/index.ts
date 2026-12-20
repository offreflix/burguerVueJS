import { defineFeature } from '../types'

// Feature "auth" (agente 1). Veja README.md. A rota /login é um ESQUELETO usado pelo guard.
export default defineFeature({
  name: 'auth',
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('./LoginView.vue'),
      meta: { title: 'Entrar' },
    },
  ],
  nav: [],
})
