import { registerCheckoutSlot } from '@/features/storefront/registry'
import { defineFeature } from '../types'

// Feature "payments" (agente 4). Veja README.md desta pasta.
// API pública para outras features: `import { PaymentStep, PixPayment, usePayment } from '@/features/payments'`.
import { PaymentStep } from './components'
export { PaymentStep, PixPayment, CardForm, CashChange, PaymentStatusBadge } from './components'
export type { PaymentSelection, CardSubmit } from './components'
export { usePayment } from './composables/usePayment'
export { validateChangeFor } from './lib/cash'
export { luhnValid, detectBrand, maskCardNumber } from './lib/card'

registerCheckoutSlot('payment', PaymentStep)

export default defineFeature({
  name: 'payments',
  routes: [
    {
      path: '/admin/payments',
      component: () => import('./views/AdminPaymentsView.vue'),
      meta: { title: 'Pagamentos', layout: 'admin', roles: ['owner', 'staff'] },
    },
  ],
  nav: [
    {
      area: 'admin',
      label: 'Pagamentos',
      to: '/admin/payments',
      icon: 'credit-card',
      roles: ['owner', 'staff'],
      order: 40,
    },
  ],
})
