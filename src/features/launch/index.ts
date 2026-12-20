import { defineFeature } from '../types'

// Feature "launch" (agente 10): landing, páginas legais, central de privacidade, páginas de erro/offline.
// Observabilidade, PWA e banner de consentimento são ligados em src/main.ts / src/App.vue.
export default defineFeature({
  name: 'launch',
  routes: [
    {
      path: '/inicio',
      name: 'landing',
      component: () => import('./views/LandingView.vue'),
      meta: { title: 'Início', layout: 'blank' },
    },
    {
      path: '/termos',
      name: 'terms',
      component: () => import('./views/TermsView.vue'),
      meta: { title: 'Termos de uso' },
    },
    {
      path: '/privacidade',
      name: 'privacy',
      component: () => import('./views/PrivacyView.vue'),
      meta: { title: 'Política de privacidade' },
    },
    {
      path: '/privacidade/meus-dados',
      name: 'privacy-center',
      component: () => import('./views/PrivacyCenterView.vue'),
      meta: { title: 'Central de privacidade' },
    },
    {
      path: '/cookies',
      name: 'cookies',
      component: () => import('./views/CookiesView.vue'),
      meta: { title: 'Cookies' },
    },
    {
      path: '/offline',
      name: 'offline',
      component: () => import('./views/OfflineView.vue'),
      meta: { title: 'Offline' },
    },
    {
      path: '/erro',
      name: 'server-error',
      component: () => import('./views/ServerErrorView.vue'),
      meta: { title: 'Erro' },
    },
  ],
  nav: [],
})
