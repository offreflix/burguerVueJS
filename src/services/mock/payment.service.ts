import { ApiError } from '@/utils/errors'
import type { PaymentService } from '../contracts'
import { scopeToTenant } from './collection'
import { ordersCol, paymentsCol } from './db'

const payments = (t: string) => scopeToTenant(paymentsCol(), t)
const now = () => new Date().toISOString()

// TODO(agent-4): payments — Pix (QR/copia-e-cola com expiração), cartão (token), dinheiro/troco,
// estorno. Backend real: gateway (Mercado Pago/Stripe/Pagar.me) + webhook; NUNCA trafegar dados de cartão.
export function createPaymentMock(): PaymentService {
  async function settle(tenantId: string, id: string, status: 'paid' | 'failed' | 'expired') {
    const payment = await payments(tenantId).update(id, {
      status,
      paidAt: status === 'paid' ? now() : undefined,
    })
    // Propaga ao pedido: pago => "received" (se aguardava pagamento); falha/expirou => cancelado.
    const order = ordersCol()
      .readAll()
      .find((o) => o.id === payment.orderId && o.tenantId === tenantId)
    if (order) {
      const orderPayment = { ...order.payment, status }
      if (status === 'paid' && order.status === 'pending_payment') {
        await scopeToTenant(ordersCol(), tenantId).update(order.id, {
          payment: orderPayment,
          status: 'received',
          updatedAt: now(),
          history: [
            ...order.history,
            { status: 'received', at: now(), by: 'system', note: 'Pagamento confirmado' },
          ],
        })
      } else {
        await scopeToTenant(ordersCol(), tenantId).update(order.id, { payment: orderPayment })
      }
    }
    return payment
  }

  return {
    async create(tenantId, input) {
      const created = await payments(tenantId).insert({
        tenantId,
        orderId: input.orderId,
        method: input.method,
        status: 'pending',
        amountCents: input.amountCents,
        changeForCents: input.changeForCents,
        pix:
          input.method === 'pix'
            ? {
                copyPaste: `00020126MOCKPIX${input.orderId}`,
                expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
              }
            : undefined,
        createdAt: now(),
      })
      return created
    },

    async get(tenantId, id) {
      return (await payments(tenantId).get(id)) ?? null
    },

    async getByOrder(tenantId, orderId) {
      return (await payments(tenantId).list((p) => p.orderId === orderId))[0] ?? null
    },

    async refund(tenantId, id) {
      const p = await payments(tenantId).get(id)
      if (!p) throw new ApiError('Pagamento não encontrado.', 404, 'NOT_FOUND')
      if (p.status !== 'paid')
        throw new ApiError('Só é possível estornar pagamentos pagos.', 422, 'VALIDATION')
      return payments(tenantId).update(id, { status: 'refunded' })
    },

    subscribe: (tenantId, paymentId, cb) =>
      payments(tenantId).subscribe((e) => e.item.id === paymentId && cb(e.item)),

    simulate: settle,
  }
}
