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
}
