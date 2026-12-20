import type { Cents, Id, ISODateTime } from './common'

export const PAYMENT_METHODS = ['pix', 'card', 'cash'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'refunded'

export interface PixData {
  /** Payload "copia e cola" (BR Code). */
  copyPaste: string
  /** Imagem do QR Code (data URL) — opcional no mock. */
  qrCodeImage?: string
  expiresAt: ISODateTime
}

export interface Payment {
  id: Id
  tenantId: Id
  orderId: Id
  method: PaymentMethod
  status: PaymentStatus
  amountCents: Cents
  pix?: PixData
  /** Dinheiro: valor para o qual o cliente quer troco. */
  changeForCents?: Cents
  /** Id no gateway (Mercado Pago, Stripe, ...). */
  providerRef?: string
  /** Cartão: SOMENTE bandeira e últimos 4 dígitos (nunca número/CVV). */
  card?: { brand: string; last4: string }
  /** Chave de idempotência usada na criação. */
  idempotencyKey?: string
  failureReason?: string
  createdAt: ISODateTime
  paidAt?: ISODateTime
  refundedAt?: ISODateTime
}

export interface CreatePaymentInput {
  orderId: Id
  method: PaymentMethod
  amountCents: Cents
  changeForCents?: Cents
  /** Cartão: token gerado pelo SDK do gateway (nunca o número do cartão!). */
  cardToken?: string
  /** Mesma chave => mesma cobrança (evita cobrar duas vezes). Padrão: pedido + método. */
  idempotencyKey?: string
}
