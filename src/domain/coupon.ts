import type { Cents, Id, ISODateTime } from './common'

export type CouponType = 'percent' | 'fixed' | 'free_shipping'

export interface Coupon {
  id: Id
  tenantId: Id
  /** Sempre em maiúsculas. */
  code: string
  type: CouponType
  /** `percent`: 1-100. `fixed`: centavos. `free_shipping`: ignorado (0). */
  value: number
  minOrderCents: Cents
  maxUses?: number
  usedCount: number
  startsAt?: ISODateTime
  expiresAt?: ISODateTime
  active: boolean
  /** Descrição interna (admin). */
  description?: string
  /** Limite de usos por cliente (telefone/e-mail normalizado). */
  perCustomerLimit?: number
  /** Dias da semana permitidos (0=domingo ... 6=sábado). Vazio/ausente = todos. */
  weekdays?: number[]
  /** Janela de horário `HH:MM` (fuso local; suporta virada de dia, ex. 22:00-02:00). */
  startTime?: string
  endTime?: string
  /** Categorias elegíveis (o desconto incide só sobre elas). Vazio/ausente = todas. */
  categoryIds?: Id[]
  /** Só vale para quem ainda não tem pedido na loja. */
  firstOrderOnly?: boolean
  /** Usos por cliente (chave = telefone/e-mail normalizado). Mantido pelo `redeem`. */
  usedBy?: Record<string, number>
}

/** Contexto opcional para validar regras avançadas (tudo opcional; o backend real DEVE recalcular). */
export interface CouponContext {
  /** Identificador do cliente (telefone só dígitos ou e-mail em minúsculas). */
  customerKey?: string
  deliveryType?: 'delivery' | 'pickup'
  deliveryFeeCents?: Cents
  /** Subtotal por categoria (centavos), para cupons restritos a categorias. */
  categorySubtotals?: Record<Id, Cents>
  /** Relógio injetável (testes). */
  now?: Date
}

export interface CouponValidation {
  valid: boolean
  discountCents: Cents
  coupon?: Coupon
  /** Cupom de frete grátis: `discountCents` = frete abatido. */
  freeShipping?: boolean
  /** Motivo quando inválido (mensagem para o cliente). */
  reason?: string
}
