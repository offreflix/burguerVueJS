import { defineFeature } from '../types'

// Feature "tracking" (agente 7). Veja README.md desta pasta.
export default defineFeature({
  name: 'tracking',
  routes: [
    {
      path: '/admin/notifications',
      name: 'admin-notifications',
      component: () => import('./NotificationsView.vue'),
      meta: { title: 'Notificações', layout: 'admin', roles: ['owner', 'staff'] },
    },
    {
      path: '/:slug/pedido/:orderId',
      name: 'order-tracking',
      component: () => import('./TrackingView.vue'),
      meta: { title: 'Acompanhar pedido', layout: 'store' },
    },
    {
      path: '/:slug/meus-pedidos',
      name: 'my-orders',
      component: () => import('./MyOrdersView.vue'),
      meta: { title: 'Meus pedidos', layout: 'store' },
    },
  ],
  nav: [
    {
      area: 'admin',
      label: 'Notificações',
      to: '/admin/notifications',
      icon: 'bell',
      roles: ['owner', 'staff'],
      order: 60,
    },
    { area: 'store', label: 'Meus pedidos', to: '/:slug/meus-pedidos', order: 30 },
  ],
})
