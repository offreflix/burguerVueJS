import type { Order } from '@/domain'
import { DEMO_TENANT_ID } from './ids'

/** Alguns pedidos de exemplo para as telas de cozinha/relatórios já terem dados. */
export function seedOrders(): Order[] {
  const now = Date.now()
  const iso = (minAgo: number) => new Date(now - minAgo * 60_000).toISOString()
  const mk = (
    n: number,
    status: Order['status'],
    minAgo: number,
    name: string,
    unit: number,
    qty: number,
    productId: string,
    productName: string,
  ): Order => {
    const sub = unit * qty
    return {
      id: `order-seed-${n}`,
      number: n,
      tenantId: DEMO_TENANT_ID,
      items: [{ productId, name: productName, unitPriceCents: unit, quantity: qty, options: [] }],
      status,
      customer: { name, phone: '11988887777' },
      delivery: { type: 'pickup', feeCents: 0 },
      payment: { method: 'cash', status: status === 'delivered' ? 'paid' : 'pending' },
      totals: { subtotalCents: sub, deliveryFeeCents: 0, discountCents: 0, totalCents: sub },
      createdAt: iso(minAgo),
      updatedAt: iso(minAgo),
      history: [{ status: 'received', at: iso(minAgo), by: 'system' }],
    }
  }
  return [
    mk(1, 'delivered', 600, 'Ana', 2890, 2, 'prod-classic', 'Station Clássico'),
    mk(2, 'delivered', 300, 'Bruno', 3490, 1, 'prod-bacon', 'Bacon Nebulosa'),
    mk(3, 'preparing', 20, 'Carla', 3290, 1, 'prod-veggie', 'Vegano Galáctico'),
    mk(4, 'received', 5, 'Diego', 2890, 1, 'prod-classic', 'Station Clássico'),
  ]
}
