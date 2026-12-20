import type {
  CouponUsageStat,
  DailyStat,
  DateRange,
  HourStat,
  Order,
  PromotionUsageStat,
  ReportSummary,
  TopProduct,
} from '@/domain'
import { toDateKey } from '@/utils/format'
import type { ReportService } from '../contracts'
import { delay } from './collection'
import { ordersCol, plansCol, subscriptionsCol, tenantsCol } from './db'

// Backend real: agregar em SQL (GROUP BY) — não trazer todos os pedidos para o cliente.
/** Agrega pedidos já filtrados por loja (pura; reaproveitável pelo backend de teste). */
export function aggregateOrders(all: Order[], range: DateRange): ReportSummary {
  const inRange = all.filter((o) => o.createdAt >= range.from && o.createdAt <= range.to)
  const valid = inRange.filter((o) => o.status !== 'cancelled')
  const revenueCents = valid.reduce((s, o) => s + o.totals.totalCents, 0)

  const products = new Map<string, TopProduct>()
  const days = new Map<string, DailyStat>()
  const coupons = new Map<string, CouponUsageStat>()
  const promos = new Map<string, PromotionUsageStat>()
  const byPaymentMethod: ReportSummary['byPaymentMethod'] = {}
  const revenueByPaymentMethod: NonNullable<ReportSummary['revenueByPaymentMethod']> = {}
  const byStatus: ReportSummary['byStatus'] = {}
  const byDeliveryType: NonNullable<ReportSummary['byDeliveryType']> = {}
  const byHour: HourStat[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    orders: 0,
    revenueCents: 0,
  }))

  for (const o of inRange) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1
  for (const o of valid) {
    const total = o.totals.totalCents
    byPaymentMethod[o.payment.method] = (byPaymentMethod[o.payment.method] ?? 0) + 1
    revenueByPaymentMethod[o.payment.method] =
      (revenueByPaymentMethod[o.payment.method] ?? 0) + total
    const dt = byDeliveryType[o.delivery.type] ?? { orders: 0, revenueCents: 0 }
    dt.orders += 1
    dt.revenueCents += total
    byDeliveryType[o.delivery.type] = dt

    const key = toDateKey(o.createdAt)
    const day = days.get(key) ?? { date: key, orders: 0, revenueCents: 0 }
    day.orders += 1
    day.revenueCents += total
    days.set(key, day)

    const h = byHour[new Date(o.createdAt).getHours()]!
    h.orders += 1
    h.revenueCents += total

    if (o.coupon) {
      const c = coupons.get(o.coupon.code) ?? { code: o.coupon.code, uses: 0, discountCents: 0 }
      c.uses += 1
      c.discountCents += o.coupon.discountCents
      coupons.set(o.coupon.code, c)
    }

    for (const pr of o.promotions ?? []) {
      const s = promos.get(pr.promotionId) ?? {
        promotionId: pr.promotionId,
        name: pr.name,
        uses: 0,
        discountCents: 0,
      }
      s.uses += 1
      s.discountCents += pr.discountCents
      promos.set(pr.promotionId, s)
    }

    for (const i of o.items) {
      const extras = i.options.reduce((s, x) => s + x.priceCents, 0)
      const p = products.get(i.productId) ?? {
        productId: i.productId,
        name: i.name,
        quantity: 0,
        revenueCents: 0,
      }
      p.quantity += i.quantity
      p.revenueCents += (i.unitPriceCents + extras) * i.quantity
      products.set(i.productId, p)
    }
  }

  // Período anterior (mesma duração, imediatamente antes) para o comparativo.
  const fromMs = new Date(range.from).getTime()
  const span = new Date(range.to).getTime() - fromMs
  const prevFrom = new Date(fromMs - span - 1).toISOString()
  const prevTo = new Date(fromMs - 1).toISOString()
  const prevIn = all.filter((o) => o.createdAt >= prevFrom && o.createdAt <= prevTo)
  const prevValid = prevIn.filter((o) => o.status !== 'cancelled')
  const prevRevenue = prevValid.reduce((s, o) => s + o.totals.totalCents, 0)

  return {
    from: range.from,
    to: range.to,
    ordersCount: valid.length,
    revenueCents,
    avgTicketCents: valid.length ? Math.round(revenueCents / valid.length) : 0,
    cancelledCount: inRange.length - valid.length,
    topProducts: [...products.values()]
      .sort((a, b) => b.quantity - a.quantity || b.revenueCents - a.revenueCents)
      .slice(0, 10),
    byDay: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
    byPaymentMethod,
    byStatus,
    revenueByPaymentMethod,
    byHour,
    byDeliveryType,
    topCoupons: [...coupons.values()].sort((a, b) => b.uses - a.uses).slice(0, 10),
    topPromotions: [...promos.values()]
      .sort((a, b) => b.discountCents - a.discountCents)
      .slice(0, 10),
    promoDiscountCents: [...promos.values()].reduce((s, p) => s + p.discountCents, 0),
    previous: {
      ordersCount: prevValid.length,
      revenueCents: prevRevenue,
      avgTicketCents: prevValid.length ? Math.round(prevRevenue / prevValid.length) : 0,
      cancelledCount: prevIn.length - prevValid.length,
    },
  }
}

// Backend real: agregar em SQL (GROUP BY) — não trazer todos os pedidos para o cliente.
export function createReportMock(): ReportService {
  return {
    async summary(tenantId, range) {
      const mine = ordersCol()
        .readAll()
        .filter((o) => o.tenantId === tenantId)
      return delay(aggregateOrders(mine, range))
    },

    async platformSummary() {
      const tenants = tenantsCol().readAll()
      const orders = ordersCol()
        .readAll()
        .filter((o) => o.status !== 'cancelled')
      const plans = new Map(
        plansCol()
          .readAll()
          .map((p) => [p.id, p]),
      )
      const mrrCents = subscriptionsCol()
        .readAll()
        .filter((s) => s.status === 'active')
        .reduce((sum, s) => sum + (plans.get(s.planId)?.priceCents ?? 0), 0)
      return delay({
        tenantsCount: tenants.length,
        activeTenants: tenants.filter((t) => t.status === 'active').length,
        mrrCents,
        ordersCount: orders.length,
        gmvCents: orders.reduce((s, o) => s + o.totals.totalCents, 0),
      })
    },
  }
}
