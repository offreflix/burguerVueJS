import { defineFeature } from '../types'

// Feature "menu-admin": cardápio editável (categorias, produtos, opções, builder).
export default defineFeature({
  name: 'menu-admin',
  routes: [
    {
      path: '/admin/menu',
      name: 'admin-menu',
      component: () => import('./MenuView.vue'),
      meta: { title: 'Cardápio', layout: 'admin', roles: ['owner', 'staff'] },
    },
  ],
  nav: [
    { area: 'admin', label: 'Cardápio', to: '/admin/menu', roles: ['owner', 'staff'], order: 10 },
  ],
})
