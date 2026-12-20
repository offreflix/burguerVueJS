import type { Cents, Id, ISODateTime } from './common'

export type CouponType = 'percent' | 'fixed'

export interface Coupon {
  id: Id
  tenantId: Id
  /** Sempre em maiúsculas. */
  code: string
  type: CouponType
  /** `percent`: 1-100. `fixed`: centavos. */
  value: number
  minOrderCents: Cents
  maxUses?: number
  usedCount: number
  startsAt?: ISODateTime
  expiresAt?: ISODateTime
  active: boolean
}

export interface CouponValidation {
  valid: boolean
  discountCents: Cents
  coupon?: Coupon
  /** Motivo quando inválido (mensagem para o cliente). */
  reason?: string
}
