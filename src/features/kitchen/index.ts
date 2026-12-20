import { defineFeature } from '../types'

// Feature "kitchen": painel de pedidos em tempo real (kanban) em /admin/orders.
export default defineFeature({
  name: 'kitchen',
  routes: [
    {
      path: '/admin/orders',
      name: 'admin-orders',
      component: () => import('./KitchenBoardView.vue'),
      meta: { title: 'Pedidos', layout: 'admin', roles: ['owner', 'staff'] },
    },
  ],
  nav: [
    {
      area: 'admin',
      label: 'Pedidos',
      to: '/admin/orders',
      icon: 'orders',
      roles: ['owner', 'staff'],
      order: 5,
    },
  ],
})
