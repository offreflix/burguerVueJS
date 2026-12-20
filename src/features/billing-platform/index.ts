import { defineFeature } from '../types'

// Feature "billing-platform" (agente 9). Veja README.md desta pasta.
// API para outras features: '@/features/billing-platform/public' (usePlanLimits etc.).
export default defineFeature({
  name: 'billing-platform',
  routes: [
    {
      path: '/planos',
      name: 'pricing',
      component: () => import('./views/PricingView.vue'),
      meta: { title: 'Planos e preços' },
    },
    {
      path: '/admin/billing',
      name: 'admin-billing',
      component: () => import('./views/BillingView.vue'),
      meta: { title: 'Assinatura', layout: 'admin', roles: ['owner', 'superadmin'] },
    },
    {
      path: '/admin/billing/invoices/:id/receipt',
      name: 'admin-billing-receipt',
      component: () => import('./views/ReceiptView.vue'),
      meta: { title: 'Recibo', layout: 'admin', roles: ['owner', 'superadmin'] },
    },
    {
      path: '/admin/onboarding',
      name: 'admin-onboarding',
      component: () => import('./views/OnboardingView.vue'),
      meta: { title: 'Primeiros passos', layout: 'admin', roles: ['owner', 'superadmin'] },
    },
    {
      path: '/platform/stores',
      name: 'platform-stores',
      component: () => import('./views/PlatformStoresView.vue'),
      meta: { title: 'Lojas e receita', layout: 'platform', roles: ['superadmin'] },
    },
    {
      path: '/platform/stores/:id',
      name: 'platform-store-detail',
      component: () => import('./views/PlatformStoreDetailView.vue'),
      meta: { title: 'Detalhe da loja', layout: 'platform', roles: ['superadmin'] },
    },
  ],
  nav: [
    {
      area: 'admin',
      label: 'Assinatura',
      to: '/admin/billing',
      icon: 'credit-card',
      roles: ['owner', 'superadmin'],
      order: 90,
    },
    {
      area: 'admin',
      label: 'Primeiros passos',
      to: '/admin/onboarding',
      icon: 'check',
      roles: ['owner', 'superadmin'],
      order: 91,
    },
    {
      area: 'platform',
      label: 'Lojas e receita',
      to: '/platform/stores',
      icon: 'store',
      roles: ['superadmin'],
      order: 10,
    },
  ],
})
