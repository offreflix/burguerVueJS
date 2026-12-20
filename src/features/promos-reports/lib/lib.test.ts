import { describe, expect, it } from 'vitest'
import type { ReportSummary } from '@/domain'
import { csvCell, reportToCsv, toCsv } from './csv'
import { formToDraft, type CouponFormState } from './couponForm'
import { deltaPercent, fillDays, parseDateKey, peakHours, resolveRange } from './periods'
import { applyPromotions, totalPromoDiscount, type Promotion } from './promotions'

describe('periods', () => {
  const now = new Date(2025, 0, 15, 14, 0)
  it('hoje, 7d e 30d cobrem dias inteiros locais', () => {
    const t = resolveRange('today', undefined, now)!
    expect(new Date(t.from).getHours()).toBe(0)
    expect(new Date(t.to).getHours()).toBe(23)
    const d7 = resolveRange('7d', undefined, now)!
    expect(fillDays([], d7)).toHaveLength(7)
    expect(fillDays([], resolveRange('30d', undefined, now)!)).toHaveLength(30)
  })
  it('custom valida datas', () => {
    expect(resolveRange('custom', { from: '2025-01-10', to: '2025-01-12' })).not.toBeNull()
    expect(resolveRange('custom', { from: '2025-01-12', to: '2025-01-10' })).toBeNull()
    expect(resolveRange('custom', { from: '', to: '2025-01-10' })).toBeNull()
    expect(parseDateKey('2025-02-30')).toBeNull()
  })
  it('fillDays preenche zeros', () => {
    const r = resolveRange('custom', { from: '2025-01-01', to: '2025-01-03' })!
    const out = fillDays([{ date: '2025-01-02', orders: 2, revenueCents: 500 }], r)
    expect(out.map((d) => d.orders)).toEqual([0, 2, 0])
  })
  it('peakHours e deltaPercent', () => {
    const byHour = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      orders: hour === 20 ? 9 : hour === 12 ? 5 : 0,
      revenueCents: 0,
    }))
    expect(peakHours(byHour, 3).map((h) => h.hour)).toEqual([20, 12])
    expect(deltaPercent(150, 100)).toBe(50)
    expect(deltaPercent(5, 0)).toBeNull()
    expect(deltaPercent(5, undefined)).toBeNull()
  })
})

describe('csv', () => {
  it('escapa aspas, separador e injeção de fórmula', () => {
    expect(csvCell('a;b')).toBe('"a;b"')
    expect(csvCell('diz "oi"')).toBe('"diz ""oi"""')
    expect(csvCell('=SOMA(A1)')).toBe("'=SOMA(A1)")
    expect(csvCell(12)).toBe('12')
    expect(
      toCsv([
        ['a', 1],
        ['b', 2],
      ]),
    ).toBe('a;1\r\nb;2')
  })
  it('reportToCsv traz resumo em reais com vírgula', () => {
    const s: ReportSummary = {
      from: '2025-01-01T00:00:00.000Z',
      to: '2025-01-02T00:00:00.000Z',
      ordersCount: 2,
      revenueCents: 12345,
      avgTicketCents: 6173,
      cancelledCount: 1,
      topProducts: [{ productId: 'p', name: 'X', quantity: 3, revenueCents: 900 }],
      byDay: [],
      byPaymentMethod: { pix: 2 },
      byStatus: {},
      revenueByPaymentMethod: { pix: 12345 },
      topCoupons: [{ code: 'CINCO', uses: 1, discountCents: 500 }],
    }
    const csv = reportToCsv(s, { from: s.from, to: s.to })
    expect(csv).toContain('Faturamento (R$);123,45')
    expect(csv).toContain('X;3;9,00')
    expect(csv).toContain('CINCO;1;5,00')
  })
})

describe('couponForm', () => {
  const f = (over: Partial<CouponFormState> = {}): CouponFormState => ({
    code: 'oi10',
    description: '',
    type: 'percent',
    value: '10',
    minOrder: '',
    maxUses: '',
    perCustomerLimit: '',
    startsAt: '',
    expiresAt: '',
    weekdays: [],
    startTime: '',
    endTime: '',
    categoryIds: [],
    firstOrderOnly: false,
    active: true,
    ...over,
  })
  it('converte e normaliza', () => {
    expect(
      formToDraft(
        f({ type: 'fixed', value: '5,50', minOrder: '30,00', maxUses: '10', weekdays: [3, 1] }),
      ),
    ).toMatchObject({
      code: 'OI10',
      value: 550,
      minOrderCents: 3000,
      maxUses: 10,
      weekdays: [1, 3],
      perCustomerLimit: undefined,
    })
    expect(formToDraft(f({ type: 'free_shipping', value: '' }))).toMatchObject({ value: 0 })
  })
  it('devolve erros por campo', () => {
    const r = formToDraft(
      f({
        code: '',
        value: '150',
        maxUses: '0',
        startTime: '10:00',
        startsAt: '2025-02-01',
        expiresAt: '2025-01-01',
      }),
    )
    expect(r).toHaveProperty('errors')
    expect(Object.keys((r as { errors: object }).errors).sort()).toEqual([
      'code',
      'expiresAt',
      'maxUses',
      'time',
      'value',
    ])
  })
})

describe('promotions', () => {
  const lines = [
    { productId: 'burger', unitPriceCents: 3000, quantity: 3 },
    { productId: 'fries', unitPriceCents: 1000, quantity: 1 },
    { productId: 'soda', unitPriceCents: 600, quantity: 1 },
  ]
  const leve3 = (over: Partial<Promotion> = {}): Promotion =>
    ({
      id: 'p1',
      tenantId: 't',
      kind: 'buy_x_pay_y',
      name: 'Leve 3 pague 2',
      productIds: ['burger'],
      buy: 3,
      pay: 2,
      active: true,
      ...over,
    }) as Promotion
  it('leve 3 pague 2 dá a unidade mais barata', () => {
    expect(applyPromotions(lines, [leve3()])).toEqual([
      { promotionId: 'p1', name: 'Leve 3 pague 2', discountCents: 3000 },
    ])
  })
  it('não aplica sem quantidade suficiente, inativa ou configuração inválida', () => {
    expect(
      applyPromotions(
        lines.slice(0, 1).map((l) => ({ ...l, quantity: 2 })),
        [leve3()],
      ),
    ).toEqual([])
    expect(applyPromotions(lines, [leve3({ active: false })])).toEqual([])
    expect(applyPromotions(lines, [leve3({ buy: 2, pay: 2 } as Partial<Promotion>)])).toEqual([])
  })
  it('grupos múltiplos e preços diferentes', () => {
    const l = [
      { productId: 'a', unitPriceCents: 1000, quantity: 4 },
      { productId: 'b', unitPriceCents: 500, quantity: 2 },
    ]
    const p = leve3({ productIds: ['a', 'b'] })
    // 6 unidades, 2 grupos: a,a,a (grátis 1000) | a,b,b (grátis 500)
    expect(totalPromoDiscount(applyPromotions(l, [p]))).toBe(1000 + 500)
  })
  it('combo por preço fechado', () => {
    const combo: Promotion = {
      id: 'c',
      tenantId: 't',
      kind: 'combo',
      name: 'Combo',
      productIds: ['burger', 'fries', 'soda'],
      comboPriceCents: 3900,
      active: true,
    }
    expect(applyPromotions(lines, [combo])).toEqual([
      { promotionId: 'c', name: 'Combo', discountCents: 700 },
    ])
    expect(applyPromotions(lines, [{ ...combo, comboPriceCents: 9999 } as Promotion])).toEqual([])
  })
  it('itens consumidos por uma promo não entram na seguinte', () => {
    const combo: Promotion = {
      id: 'c',
      tenantId: 't',
      kind: 'combo',
      name: 'Combo',
      productIds: ['burger', 'fries'],
      comboPriceCents: 3000,
      active: true,
    }
    const applied = applyPromotions(lines, [combo, leve3()])
    // combo consome 1 burger; sobram 2 => não completa leve 3
    expect(applied.map((a) => a.promotionId)).toEqual(['c'])
  })
})
