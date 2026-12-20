import { beforeEach, describe, expect, it } from 'vitest'
import type { CreateOrderInput } from '@/domain'
import { createMockServices, resetMockData } from '@/services/mock'
import { DEMO_TENANT_ID } from '@/services/mock/seed'

const T = DEMO_TENANT_ID
let s: ReturnType<typeof createMockServices>

async function newOrder(method: 'pix' | 'card' | 'cash' = 'pix') {
  return s.orders.create(T, {
    items: [
      {
        productId: 'prod-classic',
        name: 'Station Clássico',
        unitPriceCents: 2890,
        quantity: 1,
        options: [],
      },
    ],
    customer: { name: 'Teste', phone: '11988887777' },
    delivery: { type: 'delivery', feeCents: 500 },
    payment: { method },
  } as CreateOrderInput)
}

beforeEach(() => {
  resetMockData()
  s = createMockServices()
})

describe('PaymentService (mock)', () => {
  it('Pix: idempotente, aprova e move o pedido', async () => {
    const o = await newOrder('pix')
    const input = { orderId: o.id, method: 'pix' as const, amountCents: o.totals.totalCents }
    const a = await s.payments.create(T, input)
    const b = await s.payments.create(T, input)
    expect(b.id).toBe(a.id)
    expect(a.pix?.copyPaste).toBeTruthy()
    await s.payments.simulate!(T, a.id, 'paid')
    await s.payments.simulate!(T, a.id, 'failed') // ignorado: estado final
    expect((await s.payments.get(T, a.id))?.status).toBe('paid')
    expect(await s.orders.get(T, o.id)).toMatchObject({
      status: 'received',
      payment: { status: 'paid' },
    })
  })

  it('Pix expira e cancela o pedido', async () => {
    const o = await newOrder('pix')
    const p = await s.payments.create(T, { orderId: o.id, method: 'pix', amountCents: 1000 })
    await s.payments.simulate!(T, p.id, 'expired')
    expect(await s.orders.get(T, o.id)).toMatchObject({ status: 'cancelled' })
  })

  it('cartão aprovado e recusado (últimos 4 apenas)', async () => {
    const o = await newOrder('card')
    const ok = await s.payments.create(T, {
      orderId: o.id,
      method: 'card',
      amountCents: 1000,
      cardToken: 'tok_mock_visa_1111',
    })
    expect(ok).toMatchObject({ status: 'paid', card: { brand: 'visa', last4: '1111' } })
    const o2 = await newOrder('card')
    const bad = await s.payments.create(T, {
      orderId: o2.id,
      method: 'card',
      amountCents: 1000,
      cardToken: 'tok_mock_visa_0002',
    })
    expect(bad.status).toBe('failed')
    expect((await s.orders.get(T, o2.id))?.status).toBe('pending_payment')
    await expect(
      s.payments.create(T, {
        orderId: o2.id,
        method: 'card',
        amountCents: 1000,
        cardToken: '4111111111111111',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' })
  })

  it('dinheiro valida troco; reembolso só se pago e idempotente', async () => {
    const o = await newOrder('cash')
    await expect(
      s.payments.create(T, {
        orderId: o.id,
        method: 'cash',
        amountCents: 5000,
        changeForCents: 1000,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' })
    const p = await s.payments.create(T, {
      orderId: o.id,
      method: 'cash',
      amountCents: 5000,
      changeForCents: 10000,
    })
    await expect(s.payments.refund(T, p.id)).rejects.toMatchObject({ code: 'VALIDATION' })
    await s.payments.simulate!(T, p.id, 'paid')
    const r = await s.payments.refund(T, p.id)
    expect(r.status).toBe('refunded')
    expect((await s.payments.refund(T, p.id)).status).toBe('refunded')
    expect((await s.payments.list!(T)).length).toBe(1)
  })
})
