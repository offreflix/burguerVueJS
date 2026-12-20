import { beforeEach, describe, expect, it } from 'vitest'
import type { PromotionDraft } from '@/domain'
import { createMockServices, resetMockData } from './index'
import { DEMO_TENANT_ID } from './seed'

const T = DEMO_TENANT_ID
let s: ReturnType<typeof createMockServices>

const leve: PromotionDraft = {
  kind: 'buy_x_pay_y',
  name: 'Leve 2 pague 1',
  productIds: ['prod-soda'],
  buy: 2,
  pay: 1,
  active: true,
}

beforeEach(() => {
  resetMockData()
  s = createMockServices()
})

describe('PromotionService (mock)', () => {
  it('semeia promoções na loja demo e filtra as ativas', async () => {
    expect((await s.promotions.list(T)).length).toBe(3)
    const active = await s.promotions.listActive(T)
    expect(active.map((p) => p.id)).toEqual(['promo-3x2-burgers', 'promo-combo-classico'])
    expect(await s.promotions.list('outra-loja')).toEqual([])
  })

  it('cria, edita, pausa e remove', async () => {
    const created = await s.promotions.save(T, leve)
    expect(created.id).toBeTruthy()
    expect(created.tenantId).toBe(T)
    const edited = await s.promotions.save(T, { ...leve, id: created.id, name: 'Novo nome' })
    expect(edited.name).toBe('Novo nome')
    await s.promotions.save(T, { ...leve, id: created.id, active: false })
    expect((await s.promotions.listActive(T)).some((p) => p.id === created.id)).toBe(false)
    await s.promotions.remove(T, created.id)
    expect((await s.promotions.list(T)).some((p) => p.id === created.id)).toBe(false)
  })

  it('respeita a vigência', async () => {
    const p = await s.promotions.save(T, { ...leve, expiresAt: '2025-01-01T00:00:00.000Z' })
    expect(
      (await s.promotions.listActive(T, new Date('2024-12-31'))).some((x) => x.id === p.id),
    ).toBe(true)
    expect(
      (await s.promotions.listActive(T, new Date('2025-02-01'))).some((x) => x.id === p.id),
    ).toBe(false)
  })

  it('valida os campos em português', async () => {
    const bad = (d: unknown, msg: RegExp) =>
      expect(s.promotions.save(T, d as PromotionDraft)).rejects.toThrow(msg)
    await bad({ ...leve, name: ' ' }, /nome/)
    await bad({ ...leve, productIds: [] }, /produto/)
    await bad({ ...leve, buy: 1 }, /Leve/)
    await bad({ ...leve, buy: 3, pay: 3 }, /menor/)
    await bad(
      { kind: 'combo', name: 'x', productIds: ['a'], comboPriceCents: 100, active: true },
      /2 produtos/,
    )
    await bad(
      { kind: 'combo', name: 'x', productIds: ['a', 'b'], comboPriceCents: 0, active: true },
      /preço/,
    )
    await bad(
      { ...leve, startsAt: '2025-02-01T00:00:00Z', expiresAt: '2025-01-01T00:00:00Z' },
      /posterior/,
    )
  })

  it('pedido grava promoções e relatório conta o desconto', async () => {
    const order = await s.orders.create(T, {
      items: [
        { productId: 'prod-soda', name: 'Refri', unitPriceCents: 600, quantity: 2, options: [] },
      ],
      customer: { name: 'Ana', phone: '11999999999' },
      delivery: { type: 'pickup', feeCents: 0 },
      payment: { method: 'cash' },
      couponCode: 'CINCO',
      discountCents: 600 + 100,
      promotions: [{ promotionId: 'p', name: 'Leve 2 pague 1', discountCents: 600 }],
    })
    expect(order.totals.discountCents).toBe(700)
    expect(order.coupon?.discountCents).toBe(100)
    expect(order.promotions).toHaveLength(1)
    const r = await s.reports.summary(T, {
      from: new Date(Date.now() - 3600_000).toISOString(),
      to: new Date(Date.now() + 3600_000).toISOString(),
    })
    expect(r.promoDiscountCents).toBe(600)
    expect(r.topPromotions?.[0]).toMatchObject({ promotionId: 'p', uses: 1, discountCents: 600 })
  })
})
