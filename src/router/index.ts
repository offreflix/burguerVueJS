import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const BASE_TITLE = 'Burguer'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: 'Monte seu burguer' },
    },
    {
      path: '/requests',
      name: 'requests',
      component: () => import('../views/RequestsView.vue'),
      meta: { title: 'Pedidos' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
      meta: { title: 'Página não encontrada' },
    },
  ],
})

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | ${BASE_TITLE}` : BASE_TITLE
})

export default router
