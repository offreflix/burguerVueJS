import type { Cents, Id, ISODateTime } from './common'

/**
 * Promoção automática (aplicada sem código). Dinheiro em centavos.
 *
 * Regra de convivência com cupom (vitrine): as promoções são aplicadas primeiro sobre os itens;
 * o cupom incide sobre o subtotal JÁ com a promoção abatida (acumulativo). O desconto total
 * nunca passa do subtotal (`computeTotals`).
 */
interface PromotionBase {
  id: Id
  tenantId: Id
  name: string
  /** Produtos elegíveis (buy_x_pay_y) ou obrigatórios (combo). */
  productIds: Id[]
  active: boolean
  /** Janela opcional de vigência. */
  startsAt?: ISODateTime
  expiresAt?: ISODateTime
}

export interface BuyXPayYPromotion extends PromotionBase {
  kind: 'buy_x_pay_y'
  /** Leve `buy`, pague `pay` (ex.: leve 3 pague 2). */
  buy: number
  pay: number
}

export interface ComboPromotion extends PromotionBase {
  kind: 'combo'
  /** Preço fechado do combo (1 unidade de cada produto), em centavos. */
  comboPriceCents: Cents
}

export type Promotion = BuyXPayYPromotion | ComboPromotion

/** Rascunho para criar/editar (sem `tenantId`; `id` opcional na criação). */
export type PromotionDraft =
  Omit<BuyXPayYPromotion, 'id' | 'tenantId'> | Omit<ComboPromotion, 'id' | 'tenantId'>

/** Snapshot gravado no pedido. */
export interface OrderPromotion {
  promotionId: Id
  name: string
  discountCents: Cents
}
