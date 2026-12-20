import type { PaymentService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createPaymentHttp(_client?: HttpClient): PaymentService {
  const service = notImplementedService<PaymentService>({
    create: 'POST /tenants/:tenantId/payments (cria cobrança no gateway)',
    get: 'GET /tenants/:tenantId/payments/:id',
    getByOrder: 'GET /tenants/:tenantId/orders/:orderId/payment',
    list: 'GET /tenants/:tenantId/payments (admin; filtros method/status/from/to)',
    refund: 'POST /tenants/:tenantId/payments/:id/refund',
    subscribe: 'SSE /tenants/:tenantId/payments/:id/stream (atualizado por webhook do gateway)',
    simulate: 'n/a — só existe no mock (no real, o gateway chama o webhook)',
  })
  delete service.simulate // a UI usa `payments.simulate?.()` para exibir o botão de simulação
  return service
}
