import type { Order, OrderStatus } from '@/domain'
import { canTransition, computeTotals } from '@/domain'
import { ApiError } from '@/utils/errors'
import type { OrderService } from '../contracts'
import { scopeToTenant } from './collection'
import { ordersCol } from './db'

const orders = (t: string) => scopeToTenant(ordersCol(), t)
const now = () => new Date().toISOString()

// TODO(agent-6): kitchen — filtros por fila, tempo de preparo, impressão. A máquina de estados
// e o realtime já funcionam; o backend real deve aplicar as MESMAS regras (ORDER_TRANSITIONS).
export function createOrderMock(): OrderService {
  async function transition(
    tenantId: string,
    id: string,
    status: OrderStatus,
    opts?: { by?: string; note?: string },
  ): Promise<Order> {
    const col = orders(tenantId)
    const order = await col.get(id)
    if (!order) throw new ApiError(`Pedido ${id} não encontrado.`, 404, 'NOT_FOUND')
    if (!canTransition(order.status, status)) {
      throw new ApiError(`Transição inválida: ${order.status} -> ${status}.`, 422, 'VALIDATION')
    }
    const at = now()
    return col.update(id, {
      status,
      updatedAt: at,
      history: [...order.history, { status, at, by: opts?.by ?? 'system', note: opts?.note }],
    })
  }

  return {
    async create(tenantId, input) {
      if (input.items.length === 0) throw new ApiError('O pedido está vazio.', 400, 'VALIDATION')
      const existing = await orders(tenantId).list()
      const number = existing.reduce((max, o) => Math.max(max, o.number), 0) + 1
      const status: OrderStatus = input.payment.method === 'cash' ? 'received' : 'pending_payment'
      const at = now()
      const promoSum = (input.promotions ?? []).reduce((s, p) => s + p.discountCents, 0)
      const order = await orders(tenantId).insert({
        number,
        tenantId,
        items: input.items,
        status,
        customer: input.customer,
        delivery: input.delivery,
        payment: {
          method: input.payment.method,
          status: 'pending',
          changeForCents: input.payment.changeForCents,
        },
        totals: computeTotals(input.items, input.delivery.feeCents, input.discountCents ?? 0),
        coupon: input.couponCode
          ? {
              code: input.couponCode,
              discountCents: Math.max(0, (input.discountCents ?? 0) - promoSum),
            }
          : undefined,
        promotions: input.promotions?.length ? input.promotions : undefined,
        notes: input.notes,
        createdAt: at,
        updatedAt: at,
        history: [{ status, at, by: 'system' }],
      })
      return order
    },

    async get(tenantId, id) {
      return (await orders(tenantId).get(id)) ?? null
    },

    async list(tenantId, filter) {
      const list = await orders(tenantId).list(
        (o) =>
          (!filter?.statuses || filter.statuses.includes(o.status)) &&
          (!filter?.customerPhone || o.customer.phone === filter.customerPhone) &&
          (!filter?.customerUserId || o.customer.userId === filter.customerUserId) &&
          (!filter?.from || o.createdAt >= filter.from) &&
          (!filter?.to || o.createdAt <= filter.to),
      )
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },

    updateStatus: transition,
    cancel: (tenantId, id, reason) => transition(tenantId, id, 'cancelled', { note: reason }),

    subscribe: (tenantId, cb) =>
      orders(tenantId).subscribe((e) => cb({ type: e.type, order: e.item })),
  }
}
