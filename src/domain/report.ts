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

export interface HourStat {
  /** 0-23 (fuso local). */
  hour: number
  orders: number
  revenueCents: Cents
}

export interface CouponUsageStat {
  code: string
  uses: number
  discountCents: Cents
}

export interface PromotionUsageStat {
  promotionId: string
  name: string
  uses: number
  discountCents: Cents
}

export interface PeriodTotals {
  ordersCount: number
  revenueCents: Cents
  avgTicketCents: Cents
  cancelledCount: number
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
  /** Faturamento por forma de pagamento (centavos). */
  revenueByPaymentMethod?: Partial<Record<PaymentMethod, number>>
  /** Pedidos por hora do dia (24 posições). */
  byHour?: HourStat[]
  /** Pedidos/faturamento por tipo. */
  byDeliveryType?: Partial<Record<'delivery' | 'pickup', { orders: number; revenueCents: Cents }>>
  topCoupons?: CouponUsageStat[]
  /** Promoções automáticas mais usadas (descontos concedidos). */
  topPromotions?: PromotionUsageStat[]
  /** Soma dos descontos de promoções automáticas no período. */
  promoDiscountCents?: Cents
  /** Totais do período imediatamente anterior, de mesma duração (comparativo). */
  previous?: PeriodTotals
}

/** Visão do superadmin (plataforma inteira). */
export interface PlatformSummary {
  tenantsCount: number
  activeTenants: number
  mrrCents: Cents
  ordersCount: number
  gmvCents: Cents
}
