import { ApiError } from '@/utils/errors'
import type { Payment, PaymentStatus } from '@/domain'
import type { PaymentService } from '../contracts'
import { scopeToTenant } from './collection'
import { ordersCol, paymentsCol } from './db'

const payments = (t: string) => scopeToTenant(paymentsCol(), t)
const now = () => new Date().toISOString()
const PIX_TTL_MS = 15 * 60_000
const CARD_DECLINED_LAST4 = '0002'

/** Pix FAKE no formato "copia e cola" (não é um BR Code válido). */
const fakePixCode = (paymentId: string, cents: number) =>
  `00020126MOCKPIX${paymentId.replace(/-/g, '').slice(0, 12)}5204000053039865406${(cents / 100).toFixed(2)}5802BR6304MOCK`

// Mock de pagamentos (agente 4). Backend real: gateway (Mercado Pago/Stripe/Asaas) + webhook idempotente;
// NUNCA trafegar dados de cartão. Veja src/features/payments/README.md.
export function createPaymentMock(): PaymentService {
  /** Aplica o status ao pagamento e propaga ao pedido. Idempotente: status igual => no-op. */
  async function settle(
    tenantId: string,
    id: string,
    status: Extract<PaymentStatus, 'paid' | 'failed' | 'expired' | 'refunded'>,
    reason?: string,
  ): Promise<Payment> {
    const current = await payments(tenantId).get(id)
    if (!current) throw new ApiError('Pagamento não encontrado.', 404, 'NOT_FOUND')
    if (current.status === status) return current
    // Estados finais não voltam (webhook duplicado/fora de ordem é ignorado).
    const allowed = status === 'refunded' ? current.status === 'paid' : current.status === 'pending'
    if (!allowed) return current
    const payment = await payments(tenantId).update(id, {
      status,
      paidAt: status === 'paid' ? now() : current.paidAt,
      refundedAt: status === 'refunded' ? now() : current.refundedAt,
      failureReason: status === 'failed' || status === 'expired' ? reason : current.failureReason,
    })
    const order = ordersCol()
      .readAll()
      .find((o) => o.id === payment.orderId && o.tenantId === tenantId)
    if (order) {
      const orderCol = scopeToTenant(ordersCol(), tenantId)
      const orderPayment = { ...order.payment, status, paymentId: payment.id }
      if (status === 'paid' && order.status === 'pending_payment') {
        await orderCol.update(order.id, {
          payment: orderPayment,
          status: 'received',
          updatedAt: now(),
          history: [
            ...order.history,
            { status: 'received', at: now(), by: 'system', note: 'Pagamento confirmado' },
          ],
        })
      } else if (status === 'expired' && order.status === 'pending_payment') {
        await orderCol.update(order.id, {
          payment: orderPayment,
          status: 'cancelled',
          updatedAt: now(),
          history: [
            ...order.history,
            { status: 'cancelled', at: now(), by: 'system', note: 'Pix expirado' },
          ],
        })
      } else {
        // failed: o pedido segue aguardando pagamento para o cliente tentar de novo.
        await orderCol.update(order.id, { payment: orderPayment })
      }
    }
    return payment
  }

  /** Expira Pix pendente vencido (lazy, ao ler). */
  async function withExpiry(tenantId: string, p: Payment | null): Promise<Payment | null> {
    if (p && p.status === 'pending' && p.pix && new Date(p.pix.expiresAt).getTime() <= Date.now())
      return settle(tenantId, p.id, 'expired', 'Pix expirado')
    return p
  }

  return {
    async create(tenantId, input) {
      if (!(input.amountCents > 0)) throw new ApiError('Valor inválido.', 422, 'VALIDATION')
      if (
        input.method === 'cash' &&
        input.changeForCents !== undefined &&
        input.changeForCents > 0 &&
        input.changeForCents < input.amountCents
      )
        throw new ApiError('O valor do troco deve ser maior ou igual ao total.', 422, 'VALIDATION')
      const key = input.idempotencyKey ?? `${input.orderId}:${input.method}`
      const existing = (await payments(tenantId).list((p) => p.idempotencyKey === key)).find(
        (p) => p.status === 'pending' || p.status === 'paid',
      )
      if (existing) return (await withExpiry(tenantId, existing)) ?? existing

      let card: Payment['card']
      if (input.method === 'card') {
        const m = /^tok_mock_([a-z]+)_(\d{4})$/.exec(input.cardToken ?? '')
        if (!m) throw new ApiError('Token de cartão inválido.', 422, 'VALIDATION')
        card = { brand: m[1]!, last4: m[2]! }
      }
      const created = await payments(tenantId).insert({
        tenantId,
        orderId: input.orderId,
        method: input.method,
        status: 'pending',
        amountCents: input.amountCents,
        changeForCents: input.method === 'cash' ? input.changeForCents : undefined,
        card,
        idempotencyKey: key,
        createdAt: now(),
      } as Omit<Payment, 'id'>)
      let result = created
      if (input.method === 'pix') {
        result = await payments(tenantId).update(created.id, {
          pix: {
            copyPaste: fakePixCode(created.id, input.amountCents),
            expiresAt: new Date(Date.now() + PIX_TTL_MS).toISOString(),
          },
        })
      } else {
        const order = ordersCol()
          .readAll()
          .find((o) => o.id === input.orderId && o.tenantId === tenantId)
        if (order)
          await scopeToTenant(ordersCol(), tenantId).update(order.id, {
            payment: { ...order.payment, paymentId: created.id },
          })
      }
      if (input.method === 'card') {
        return card!.last4 === CARD_DECLINED_LAST4
          ? settle(tenantId, created.id, 'failed', 'Cartão recusado pelo emissor')
          : settle(tenantId, created.id, 'paid')
      }
      return result
    },

    async get(tenantId, id) {
      return withExpiry(tenantId, (await payments(tenantId).get(id)) ?? null)
    },

    async getByOrder(tenantId, orderId) {
      const all = await payments(tenantId).list((p) => p.orderId === orderId)
      const latest = all.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).at(-1) ?? null
      return withExpiry(tenantId, latest)
    },

    async list(tenantId) {
      const all = await payments(tenantId).list()
      const fresh = await Promise.all(all.map((p) => withExpiry(tenantId, p)))
      return fresh
        .filter((p): p is Payment => !!p)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },

    async refund(tenantId, id) {
      const p = await payments(tenantId).get(id)
      if (!p) throw new ApiError('Pagamento não encontrado.', 404, 'NOT_FOUND')
      if (p.status === 'refunded') return p // idempotente
      if (p.status !== 'paid')
        throw new ApiError('Só é possível estornar pagamentos pagos.', 422, 'VALIDATION')
      return settle(tenantId, id, 'refunded')
    },

    subscribe: (tenantId, paymentId, cb) =>
      payments(tenantId).subscribe((e) => e.item.id === paymentId && cb(e.item)),

    simulate: (tenantId, id, status) =>
      settle(
        tenantId,
        id,
        status,
        status === 'failed' ? 'Pagamento recusado (simulação)' : undefined,
      ),
  }
}
