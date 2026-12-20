import type { OrderService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createOrderHttp(_client?: HttpClient): OrderService {
  return notImplementedService<OrderService>({
    create: 'POST /tenants/:tenantId/orders (backend recalcula totais e valida estoque/horário)',
    get: 'GET /tenants/:tenantId/orders/:id',
    list: 'GET /tenants/:tenantId/orders?status=&from=&to=&customerPhone=',
    updateStatus: 'PATCH /tenants/:tenantId/orders/:id/status',
    cancel: 'POST /tenants/:tenantId/orders/:id/cancel',
    subscribe: 'SSE GET /tenants/:tenantId/orders/stream (ou WebSocket / Supabase Realtime)',
  })
}
