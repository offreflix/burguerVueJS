import { beforeEach, describe, expect, it } from 'vitest'
import { aggregateOrders } from './report.service'
import { createMockServices, resetMockData } from './index'
import { DEMO_TENANT_ID, seedHistoricalOrders } from './seed'

const T = DEMO_TENANT_ID
let s: ReturnType<typeof createMockServices>
const day = 86_400_000

beforeEach(() => {
  resetMockData()
  s = createMockServices()
})

describe('seed histórico', () => {
  it('é determinístico, cobre ~30 dias e fica fora de hoje', () => {
    const a = seedHistoricalOrders()
    const b = seedHistoricalOrders()
    expect(a.map((o) => o.totals.totalCents)).toEqual(b.map((o) => o.totals.totalCents))
    expect(a.length).toBeGreaterThan(200)
    const days = new Set(a.map((o) => new Date(o.createdAt).toDateString()))
    expect(days.size).toBe(30)
    expect(a.every((o) => new Date(o.createdAt) < new Date(new Date().setHours(0, 0, 0, 0)))).toBe(
      true,
    )
    expect(
      a.every(
        (o) =>
          o.totals.totalCents ===
          o.totals.subtotalCents - o.totals.discountCents + o.totals.deliveryFeeCents,
      ),
    ).toBe(true)
    expect(new Set(a.map((o) => o.number)).size).toBe(a.length)
  })
})

describe('ReportService (mock)', () => {
  const last30 = () => ({
    from: new Date(Date.now() - 31 * day).toISOString(),
    to: new Date(Date.now() + day).toISOString(),
  })

  it('agrega pedidos reais do mock: dia, hora, tipo, pagamento, cupons', async () => {
    const r = await s.reports.summary(T, last30())
    expect(r.ordersCount).toBeGreaterThan(200)
    expect(r.byDay.length).toBeGreaterThanOrEqual(30)
    expect(r.byHour).toHaveLength(24)
    expect(r.byHour!.reduce((n, h) => n + h.orders, 0)).toBe(r.ordersCount)
    expect(r.byDay.reduce((n, d) => n + d.revenueCents, 0)).toBe(r.revenueCents)
    const types = r.byDeliveryType!
    expect((types.delivery?.orders ?? 0) + (types.pickup?.orders ?? 0)).toBe(r.ordersCount)
    expect(r.revenueByPaymentMethod!.pix).toBeGreaterThan(0)
    expect(r.topCoupons!.length).toBeGreaterThan(0)
    expect(r.topProducts.length).toBeLessThanOrEqual(10)
    expect(r.avgTicketCents).toBe(Math.round(r.revenueCents / r.ordersCount))
    // jantar concentra o pico
    const peak = [...r.byHour!].sort((a, b) => b.orders - a.orders)[0]!
    expect([12, 13, 19, 20, 21]).toContain(peak.hour)
  })

  it('compara com o período anterior de mesma duração', async () => {
    const r = await s.reports.summary(T, {
      from: new Date(Date.now() - 7 * day).toISOString(),
      to: new Date().toISOString(),
    })
    expect(r.previous!.ordersCount).toBeGreaterThan(0)
    expect(r.previous!.revenueCents).toBeGreaterThan(0)
  })

  it('cancelados ficam fora do faturamento e de loja alheia', async () => {
    const r = await s.reports.summary(T, last30())
    expect(r.cancelledCount).toBeGreaterThan(0)
    const other = await s.reports.summary('outra', last30())
    expect(other.ordersCount).toBe(0)
    expect(other.previous!.ordersCount).toBe(0)
  })

  it('intervalo vazio retorna zeros sem dividir por zero', () => {
    const r = aggregateOrders([], {
      from: '2025-01-01T00:00:00.000Z',
      to: '2025-01-02T00:00:00.000Z',
    })
    expect(r).toMatchObject({ ordersCount: 0, avgTicketCents: 0, revenueCents: 0 })
  })
})
