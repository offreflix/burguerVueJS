import { defineFeature } from '../types'

// Feature "promos-reports": cupons, relatórios e visão geral do dia. Veja README.md.
export default defineFeature({
  name: 'promos-reports',
  routes: [
    {
      path: '/admin/overview',
      name: 'admin-overview',
      component: () => import('./OverviewView.vue'),
      meta: { title: 'Visão geral', layout: 'admin', roles: ['owner', 'superadmin'] },
    },
    {
      path: '/admin/coupons',
      name: 'admin-coupons',
      component: () => import('./CouponsView.vue'),
      meta: { title: 'Cupons', layout: 'admin', roles: ['owner', 'superadmin'] },
    },
    {
      path: '/admin/promotions',
      name: 'admin-promotions',
      component: () => import('./PromotionsView.vue'),
      meta: { title: 'Promoções', layout: 'admin', roles: ['owner', 'superadmin'] },
    },
    {
      path: '/admin/reports',
      name: 'admin-reports',
      component: () => import('./ReportsView.vue'),
      meta: { title: 'Relatórios', layout: 'admin', roles: ['owner', 'superadmin'] },
    },
  ],
  nav: [
    {
      area: 'admin',
      label: 'Visão geral',
      to: '/admin/overview',
      icon: 'chart',
      roles: ['owner', 'superadmin'],
      order: 1,
    },
    {
      area: 'admin',
      label: 'Cupons',
      to: '/admin/coupons',
      icon: 'ticket',
      roles: ['owner', 'superadmin'],
      order: 40,
    },
    {
      area: 'admin',
      label: 'Promoções',
      to: '/admin/promotions',
      icon: 'tag',
      roles: ['owner', 'superadmin'],
      order: 42,
    },
    {
      area: 'admin',
      label: 'Relatórios',
      to: '/admin/reports',
      icon: 'chart',
      roles: ['owner', 'superadmin'],
      order: 41,
    },
  ],
})
