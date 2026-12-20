import type { CouponService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createCouponHttp(_client?: HttpClient): CouponService {
  return notImplementedService<CouponService>({
    list: 'GET /tenants/:tenantId/coupons',
    save: 'POST|PUT /tenants/:tenantId/coupons[/:id]',
    remove: 'DELETE /tenants/:tenantId/coupons/:id',
    validate: 'POST /tenants/:tenantId/coupons/validate',
    redeem: 'POST /tenants/:tenantId/coupons/redeem (idealmente interno ao POST /orders)',
  })
}
