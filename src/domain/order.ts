import type { Cents, Id, ISODateTime } from './common'
import type { SelectedOption } from './cart'
import type { Address } from './delivery'
import type { OrderPromotion } from './promotion'
import type { PaymentMethod, PaymentStatus } from './payment'

export const ORDER_STATUSES = [
  'pending_payment',
  'received',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'cancelled',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Aguardando pagamento',
  received: 'Recebido',
  preparing: 'Em preparo',
  ready: 'Pronto',
  out_for_delivery: 'Saiu para entrega',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
}

/** Transições permitidas (máquina de estados do pedido). */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending_payment: ['received', 'cancelled'],
  received: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out_for_delivery', 'delivered', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to)
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value)
}

/** Snapshot do item no momento do pedido (preços não mudam depois). */
export interface OrderItem {
  productId: Id
  name: string
  unitPriceCents: Cents
  quantity: number
  options: SelectedOption[]
  notes?: string
}

export interface OrderCustomer {
  userId?: Id
  name: string
  phone: string
  cpf?: string
  email?: string
}

export type DeliveryType = 'delivery' | 'pickup'

export interface OrderDelivery {
  type: DeliveryType
  address?: Address
  feeCents: Cents
  etaMinutes?: number
}

export interface OrderPayment {
  method: PaymentMethod
  status: PaymentStatus
  paymentId?: Id
  changeForCents?: Cents
}

export interface OrderTotals {
  subtotalCents: Cents
  deliveryFeeCents: Cents
  discountCents: Cents
  totalCents: Cents
}

export interface OrderCoupon {
  code: string
  discountCents: Cents
}

export interface OrderHistoryEntry {
  status: OrderStatus
  at: ISODateTime
  /** Quem alterou (userId) ou `system`. */
  by?: string
  note?: string
}

export interface Order {
  id: Id
  /** Número sequencial por loja (exibido ao cliente). */
  number: number
  tenantId: Id
  items: OrderItem[]
  status: OrderStatus
  customer: OrderCustomer
  delivery: OrderDelivery
  payment: OrderPayment
  totals: OrderTotals
  coupon?: OrderCoupon
  /** Promoções automáticas aplicadas (já incluídas em `totals.discountCents`). */
  promotions?: OrderPromotion[]
  notes?: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
  history: OrderHistoryEntry[]
}

export interface CreateOrderInput {
  items: OrderItem[]
  customer: OrderCustomer
  delivery: OrderDelivery
  payment: Pick<OrderPayment, 'method' | 'changeForCents'>
  couponCode?: string
  /** Desconto TOTAL (cupom + promoções). O backend real DEVE recalcular; no mock é aceito como informado. */
  discountCents?: Cents
  /** Promoções automáticas aplicadas (parte do `discountCents`). */
  promotions?: OrderPromotion[]
  notes?: string
}

export interface OrderFilter {
  statuses?: OrderStatus[]
  customerPhone?: string
  customerUserId?: Id
  from?: ISODateTime
  to?: ISODateTime
}

export interface OrderEvent {
  type: 'created' | 'updated' | 'deleted'
  order: Order
}
