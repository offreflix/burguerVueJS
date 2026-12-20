import { createRouter, createWebHistory } from 'vue-router'
import type { Role } from '@/domain'
import { featureRoutes } from '@/features/registry'
import type { LayoutName } from '@/features/types'
import HomeView from '../views/HomeView.vue'
import { installGuards } from './guards'

const BASE_TITLE = 'Burguer'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    /** Layout em volta da página (padrão 'default'). */
    layout?: LayoutName
    /** Papéis com acesso. Layouts `admin`/`platform` têm padrão seguro. */
    roles?: Role[]
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Fluxo legado (montador de burguer) — será absorvido pelas features.
    { path: '/', name: 'home', component: HomeView, meta: { title: 'Monte seu burguer' } },
    {
      path: '/requests',
      name: 'requests',
      component: () => import('../views/RequestsView.vue'),
      meta: { title: 'Pedidos' },
    },

    // Cascas das áreas (as features acrescentam rotas com paths absolutos).
    {
      path: '/admin',
      name: 'admin-home',
      component: () => import('../views/shell/AdminHomeView.vue'),
      meta: { title: 'Painel', layout: 'admin' },
    },
    {
      path: '/platform',
      name: 'platform-home',
      component: () => import('../views/shell/PlatformHomeView.vue'),
      meta: { title: 'Plataforma', layout: 'platform' },
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: () => import('../views/shell/ForbiddenView.vue'),
      meta: { title: 'Acesso negado' },
    },

    ...featureRoutes,

    // Vitrine pública da loja: /:slug (rotas estáticas acima têm prioridade).
    {
      path: '/:slug',
      name: 'store-home',
      component: () => import('../views/shell/StoreHomeView.vue'),
      meta: { title: 'Cardápio', layout: 'store' },
    },

    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
      meta: { title: 'Página não encontrada' },
    },
  ],
})

installGuards(router)

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | ${BASE_TITLE}` : BASE_TITLE
})

export default router
