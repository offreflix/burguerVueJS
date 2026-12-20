import type { PromotionService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createPromotionHttp(_client?: HttpClient): PromotionService {
  return notImplementedService<PromotionService>({
    list: 'GET /tenants/:tenantId/promotions',
    listActive: 'GET /tenants/:tenantId/promotions?active=true (público; só vigentes)',
    save: 'POST|PUT /tenants/:tenantId/promotions[/:id]',
    remove: 'DELETE /tenants/:tenantId/promotions/:id',
  })
}
