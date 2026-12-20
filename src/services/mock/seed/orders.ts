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
    ...seedHistoricalOrders(),
    mk(1, 'delivered', 600, 'Ana', 2890, 2, 'prod-classic', 'Station Clássico'),
    mk(2, 'delivered', 300, 'Bruno', 3490, 1, 'prod-bacon', 'Bacon Nebulosa'),
    mk(3, 'preparing', 20, 'Carla', 3290, 1, 'prod-veggie', 'Vegano Galáctico'),
    mk(4, 'received', 5, 'Diego', 2890, 1, 'prod-classic', 'Station Clássico'),
  ]
}

/** PRNG determinístico (mulberry32) para o histórico ser estável entre execuções. */
function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CATALOG = [
  { id: 'prod-classic', name: 'Station Clássico', price: 2890, w: 5 },
  { id: 'prod-bacon', name: 'Bacon Nebulosa', price: 3490, w: 4 },
  { id: 'prod-veggie', name: 'Vegano Galáctico', price: 3290, w: 1 },
  { id: 'prod-double', name: 'Duplo Supernova', price: 4290, w: 4 },
  { id: 'prod-chicken', name: 'Frango Crocante', price: 3090, w: 2 },
  { id: 'prod-fries', name: 'Batata Frita', price: 1490, w: 5 },
  { id: 'prod-onion', name: 'Anéis de Cebola', price: 1690, w: 2 },
  { id: 'prod-soda', name: 'Refrigerante Lata', price: 600, w: 6 },
  { id: 'prod-shake', name: 'Milk Shake', price: 1990, w: 2 },
  { id: 'prod-brownie', name: 'Brownie com Sorvete', price: 1890, w: 1 },
]
const NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Hugo', 'Iara', 'João']
/** Horas de pedido com peso (almoço e jantar concentram a demanda). */
const HOURS = [
  [11, 2],
  [12, 8],
  [13, 6],
  [14, 2],
  [18, 3],
  [19, 8],
  [20, 10],
  [21, 7],
  [22, 3],
  [23, 1],
] as const

function pick<T>(rand: () => number, list: readonly (readonly [T, number])[]): T {
  const total = list.reduce((s, [, w]) => s + w, 0)
  let r = rand() * total
  for (const [v, w] of list) {
    r -= w
    if (r < 0) return v
  }
  return list[0]![0]
}

/**
 * ~30 dias de pedidos entregues/cancelados (determinístico) para relatórios terem dados.
 * Hoje fica de fora: os pedidos "de hoje" são os 4 do seed principal.
 */
export function seedHistoricalOrders(days = 30): Order[] {
  const rand = rng(20260101)
  const out: Order[] = []
  const base = new Date()
  let n = 5
  for (let d = days; d >= 1; d--) {
    const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() - d)
    const weekend = day.getDay() === 5 || day.getDay() === 6
    const count = Math.round((weekend ? 14 : 8) + rand() * 5)
    for (let i = 0; i < count; i++) {
      const at = new Date(day)
      at.setHours(
        pick(
          rand,
          HOURS.map(([h, w]) => [h, w] as const),
        ),
        Math.floor(rand() * 60),
        0,
        0,
      )
      const lines = 1 + Math.floor(rand() * 3)
      const items = Array.from({ length: lines }, () => {
        const p = pick(
          rand,
          CATALOG.map((c) => [c, c.w] as const),
        )
        return {
          productId: p.id,
          name: p.name,
          unitPriceCents: p.price,
          quantity: 1 + (rand() < 0.25 ? 1 : 0),
          options: [],
        }
      })
      const sub = items.reduce((s, it) => s + it.unitPriceCents * it.quantity, 0)
      const isDelivery = rand() < 0.62
      const fee = isDelivery ? 500 : 0
      const coupon =
        sub >= 3000 && rand() < 0.18
          ? rand() < 0.5
            ? { code: 'CINCO', discountCents: 500 }
            : sub >= 2000
              ? { code: 'BEMVINDO10', discountCents: Math.round(sub * 0.1) }
              : undefined
          : undefined
      const discount = coupon?.discountCents ?? 0
      const cancelled = rand() < 0.06
      const method = pick(rand, [
        ['pix', 6],
        ['card', 3],
        ['cash', 1],
      ] as const)
      const iso = at.toISOString()
      const status: Order['status'] = cancelled ? 'cancelled' : 'delivered'
      out.push({
        id: `order-hist-${n}`,
        number: n++,
        tenantId: DEMO_TENANT_ID,
        items,
        status,
        customer: {
          name: NAMES[Math.floor(rand() * NAMES.length)]!,
          phone: `1198${String(1000000 + Math.floor(rand() * 8999999))}`,
        },
        delivery: { type: isDelivery ? 'delivery' : 'pickup', feeCents: fee },
        payment: { method, status: cancelled ? 'refunded' : 'paid' },
        totals: {
          subtotalCents: sub,
          deliveryFeeCents: fee,
          discountCents: discount,
          totalCents: sub - discount + fee,
        },
        coupon,
        createdAt: iso,
        updatedAt: iso,
        history: [
          { status: 'received', at: iso, by: 'system' },
          { status, at: iso, by: 'system' },
        ],
      })
    }
  }
  return out
}
