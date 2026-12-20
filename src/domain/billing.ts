import type { Cents, Id, ISODateTime } from './common'

export type BillingInterval = 'month' | 'year'

export interface PlanLimits {
  /** `null` = ilimitado. */
  products: number | null
  ordersPerMonth: number | null
  staff: number | null
}

export interface Plan {
  id: Id
  name: string
  priceCents: Cents
  interval: BillingInterval
  features: string[]
  limits: PlanLimits
  active: boolean
  /** Preço do ciclo anual (total do ano, em centavos). Ausente = 12 meses com 20% de desconto. */
  yearlyPriceCents?: Cents
  /** Frase curta exibida na página de preços. */
  description?: string
  /** Destaca o plano ("mais popular"). */
  highlighted?: boolean
}

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled'

export interface Subscription {
  id: Id
  tenantId: Id
  planId: Id
  status: SubscriptionStatus
  currentPeriodEnd: ISODateTime
  trialEndsAt?: ISODateTime
  cancelAtPeriodEnd?: boolean
  /** Ciclo de cobrança escolhido (padrão `month`). */
  interval?: BillingInterval
  canceledAt?: ISODateTime
}

export type InvoiceStatus = 'open' | 'paid' | 'void'

export interface Invoice {
  id: Id
  tenantId: Id
  subscriptionId: Id
  amountCents: Cents
  status: InvoiceStatus
  issuedAt: ISODateTime
  dueAt: ISODateTime
  paidAt?: ISODateTime
  /** Número legível (ex.: `2026-0003`). */
  number?: string
  description?: string
}

/**
 * Método de pagamento da ASSINATURA (mock). NUNCA guarda número completo/CVV: só o que o
 * provedor devolve (token/bandeira/final). No backend real é um `payment_method` do Stripe/Asaas.
 */
export interface BillingPaymentMethod {
  id: Id
  tenantId: Id
  brand: 'visa' | 'mastercard' | 'elo' | 'amex' | 'other'
  last4: string
  holder: string
  expMonth: number
  expYear: number
}
