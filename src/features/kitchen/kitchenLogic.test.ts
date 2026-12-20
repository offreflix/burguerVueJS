import { describe, expect, it } from 'vitest'
import type { Order } from '@/domain'
import {
  elapsedMinutes,
  filterOrders,
  formatElapsed,
  groupByStatus,
  isLate,
  nextStatus,
} from './kitchenLogic'

const NOW = Date.parse('2026-01-01T12:00:00Z')
function mk(p: Partial<Order> = {}): Order {
  return {
    id: 'o1',
    number: 7,
    tenantId: 't',
    items: [
      { productId: 'p', name: 'Bacon Nebulosa', unitPriceCents: 1000, quantity: 1, options: [] },
    ],
    status: 'received',
    customer: { name: 'José Álvaro', phone: '11999990000' },
    delivery: { type: 'delivery', feeCents: 0 },
    payment: { method: 'pix', status: 'paid' },
    totals: { subtotalCents: 1000, deliveryFeeCents: 0, discountCents: 0, totalCents: 1000 },
    createdAt: new Date(NOW - 10 * 60_000).toISOString(),
    updatedAt: new Date(NOW).toISOString(),
    history: [],
    ...p,
  }
}

describe('kitchenLogic', () => {
  it('nextStatus segue o fluxo e pula entrega na retirada', () => {
    expect(nextStatus(mk())).toBe('preparing')
    expect(nextStatus(mk({ status: 'ready' }))).toBe('out_for_delivery')
    expect(nextStatus(mk({ status: 'ready', delivery: { type: 'pickup', feeCents: 0 } }))).toBe(
      'delivered',
    )
    expect(nextStatus(mk({ status: 'delivered' }))).toBeNull()
    expect(nextStatus(mk({ status: 'cancelled' }))).toBeNull()
  })

  it('tempo decorrido e atraso', () => {
    expect(elapsedMinutes(mk(), NOW)).toBe(10)
    expect(isLate(mk(), NOW)).toBe(false)
    expect(isLate(mk({ createdAt: new Date(NOW - 45 * 60_000).toISOString() }), NOW)).toBe(true)
    // finalizados nunca são "atrasados"
    expect(
      isLate(
        mk({ status: 'delivered', createdAt: new Date(NOW - 99 * 60_000).toISOString() }),
        NOW,
      ),
    ).toBe(false)
    // ETA do pedido define o limite
    expect(isLate(mk({ delivery: { type: 'delivery', feeCents: 0, etaMinutes: 5 } }), NOW)).toBe(
      true,
    )
    expect(formatElapsed(5)).toBe('5 min')
    expect(formatElapsed(125)).toBe('2 h 5 min')
  })

  it('busca ignora acentos e aceita #número', () => {
    const list = [mk(), mk({ id: 'o2', number: 8, customer: { name: 'Maria', phone: '1' } })]
    expect(filterOrders(list, { query: 'jose alvaro', type: '' })).toHaveLength(1)
    expect(filterOrders(list, { query: '#8', type: '' })[0].id).toBe('o2')
    expect(filterOrders(list, { query: 'bacon', type: 'pickup' })).toHaveLength(0)
  })

  it('agrupa por status com fila mais antiga primeiro', () => {
    const a = mk({ id: 'a', createdAt: '2026-01-01T11:00:00Z' })
    const b = mk({ id: 'b', createdAt: '2026-01-01T10:00:00Z' })
    const g = groupByStatus([a, b])
    expect(g.received.map((o) => o.id)).toEqual(['b', 'a'])
    expect(g.preparing).toEqual([])
  })
})
