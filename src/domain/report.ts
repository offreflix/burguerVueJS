import type { Cents, Id } from './common'
import type { OrderStatus } from './order'
import type { PaymentMethod } from './payment'

export interface TopProduct {
  productId: Id
  name: string
  quantity: number
  revenueCents: Cents
}

export interface DailyStat {
  /** `YYYY-MM-DD` (fuso local). */
  date: string
  orders: number
  revenueCents: Cents
}

export interface ReportSummary {
  from: string
  to: string
  ordersCount: number
  /** Soma dos pedidos não cancelados. */
  revenueCents: Cents
  avgTicketCents: Cents
  cancelledCount: number
  topProducts: TopProduct[]
  byDay: DailyStat[]
  byPaymentMethod: Partial<Record<PaymentMethod, number>>
  byStatus: Partial<Record<OrderStatus, number>>
}

/** Visão do superadmin (plataforma inteira). */
export interface PlatformSummary {
  tenantsCount: number
  activeTenants: number
  mrrCents: Cents
  ordersCount: number
  gmvCents: Cents
}
