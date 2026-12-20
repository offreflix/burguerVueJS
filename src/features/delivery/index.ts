import { registerCheckoutSlot } from '@/features/storefront/registry'
import { defineFeature } from '../types'

import DeliveryStep from './DeliveryStep.vue'
export { DeliveryStep }
export type { DeliverySelection } from './DeliveryStep.vue'
export { useDeliveryQuote, isAddressComplete } from './useDeliveryQuote'
export type { AddressDraft } from './useDeliveryQuote'

// Feature "delivery". Veja README.md desta pasta.
registerCheckoutSlot('delivery', DeliveryStep)

export default defineFeature({
  name: 'delivery',
  routes: [
    {
      path: '/admin/delivery',
      component: () => import('./DeliveryAdminView.vue'),
      meta: { title: 'Entrega e retirada', layout: 'admin', roles: ['owner', 'staff'] },
    },
  ],
  nav: [
    {
      area: 'admin',
      label: 'Entrega',
      to: '/admin/delivery',
      roles: ['owner', 'staff'],
      order: 40,
    },
  ],
})
