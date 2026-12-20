import type { Coupon } from '@/domain'
import { DEMO_TENANT_ID } from './ids'

export function seedCoupons(): Coupon[] {
  return [
    {
      id: 'coupon-bemvindo',
      tenantId: DEMO_TENANT_ID,
      code: 'BEMVINDO10',
      type: 'percent',
      value: 10,
      minOrderCents: 2000,
      usedCount: 0,
      active: true,
    },
    {
      id: 'coupon-5off',
      tenantId: DEMO_TENANT_ID,
      code: 'CINCO',
      type: 'fixed',
      value: 500,
      minOrderCents: 3000,
      maxUses: 100,
      usedCount: 0,
      active: true,
    },
  ]
}
