import type { DailyStat, ReportSummary } from '@/domain'
import { toDateKey } from '@/utils/format'
import type { ReportService } from '../contracts'
import { delay } from './collection'
import { ordersCol, plansCol, subscriptionsCol, tenantsCol } from './db'

// TODO(agent-8): promos-reports — comparativo com período anterior, horário de pico, export CSV.
// Backend real: agregar em SQL (GROUP BY) — não trazer todos os pedidos para o cliente.
export function createReportMock(): ReportService {
  return {
    async summary(tenantId, range) {
      const inRange = ordersCol()
        .readAll()
        .filter(
          (o) => o.tenantId === tenantId && o.createdAt >= range.from && o.createdAt <= range.to,
        )
      const valid = inRange.filter((o) => o.status !== 'cancelled')
      const revenueCents = valid.reduce((s, o) => s + o.totals.totalCents, 0)

      const products = new Map<
        string,
        { productId: string; name: string; quantity: number; revenueCents: number }
      >()
      const days = new Map<string, DailyStat>()
      const byPaymentMethod: ReportSummary['byPaymentMethod'] = {}
      const byStatus: ReportSummary['byStatus'] = {}

      for (const o of inRange) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1
      for (const o of valid) {
        byPaymentMethod[o.payment.method] = (byPaymentMethod[o.payment.method] ?? 0) + 1
        const key = toDateKey(o.createdAt)
        const day = days.get(key) ?? { date: key, orders: 0, revenueCents: 0 }
        day.orders += 1
        day.revenueCents += o.totals.totalCents
        days.set(key, day)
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

      return delay({
        from: range.from,
        to: range.to,
        ordersCount: valid.length,
        revenueCents,
        avgTicketCents: valid.length ? Math.round(revenueCents / valid.length) : 0,
        cancelledCount: inRange.length - valid.length,
        topProducts: [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5),
        byDay: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
        byPaymentMethod,
        byStatus,
      })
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
