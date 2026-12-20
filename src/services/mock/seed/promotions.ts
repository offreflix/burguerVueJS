import type { Promotion } from '@/domain'
import { DEMO_TENANT_ID } from './ids'

export function seedPromotions(): Promotion[] {
  const tenantId = DEMO_TENANT_ID
  return [
    {
      id: 'promo-3x2-burgers',
      tenantId,
      kind: 'buy_x_pay_y',
      name: 'Leve 3, pague 2 em hambúrgueres',
      productIds: ['prod-classic', 'prod-bacon', 'prod-veggie'],
      buy: 3,
      pay: 2,
      active: true,
    },
    {
      id: 'promo-combo-classico',
      tenantId,
      kind: 'combo',
      name: 'Combo Clássico (burger + batata + refri)',
      productIds: ['prod-classic', 'prod-fries', 'prod-soda'],
      comboPriceCents: 4290,
      active: true,
    },
    {
      id: 'promo-2x1-onion',
      tenantId,
      kind: 'buy_x_pay_y',
      name: 'Anéis de cebola: leve 2, pague 1',
      productIds: ['prod-onion'],
      buy: 2,
      pay: 1,
      active: false,
    },
  ]
}
