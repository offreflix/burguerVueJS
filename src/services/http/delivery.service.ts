import type { DeliveryService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createDeliveryHttp(_client?: HttpClient): DeliveryService {
  return notImplementedService<DeliveryService>({
    lookupCep: 'GET /cep/:cep (proxy do ViaCEP — evita CORS/CSP no front)',
    quote: 'POST /tenants/:tenantId/delivery/quote',
    listZones: 'GET /tenants/:tenantId/delivery/zones',
    saveZone: 'POST|PUT /tenants/:tenantId/delivery/zones[/:id]',
    getSettings: 'GET /tenants/:tenantId/delivery/settings',
    saveSettings: 'PUT /tenants/:tenantId/delivery/settings',
    deleteZone: 'DELETE /tenants/:tenantId/delivery/zones/:id',
  })
}
