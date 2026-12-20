import type { Id, ISODateTime, Order, OrderStatus, TenantEntity } from '@/domain'
import { canTransition, ORDER_STATUS_LABEL } from '@/domain'
import { formatBRL } from '@/utils/format'
import { onlyDigits } from '@/utils/validation'

// ------------------------------------------------------------------ Tipos (mock aditivo da feature)

export interface OrderRating extends TenantEntity {
  orderId: Id
  /** 1 a 5. */
  stars: number
  comment?: string
  createdAt: ISODateTime
}

export type OutboxChannel = 'whatsapp' | 'email'

/** Mensagem "enviada" ao cliente. No mock só é REGISTRADA (nada sai do navegador). */
export interface OutboxMessage extends TenantEntity {
  channel: OutboxChannel
  /** Telefone (dígitos) ou e-mail do destinatário. */
  to: string
  subject?: string
  body: string
  orderId: Id
  /** Status do pedido que originou a mensagem (dedupe: orderId+status+channel). */
  status: OrderStatus
  /** Link wa.me pré-preenchido (somente WhatsApp). */
  link?: string
  createdAt: ISODateTime
}

// ------------------------------------------------------------------ Linha do tempo

export type StepState = 'done' | 'current' | 'upcoming'
export interface TimelineStep {
  status: OrderStatus
  label: string
  state: StepState
  at?: ISODateTime
}

const DELIVERY_FLOW: OrderStatus[] = [
  'pending_payment',
  'received',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
]
const PICKUP_FLOW: OrderStatus[] = [
  'pending_payment',
  'received',
  'preparing',
  'ready',
  'delivered',
]

export function statusLabel(order: Pick<Order, 'delivery'>, status: OrderStatus): string {
  if (order.delivery.type === 'pickup') {
    if (status === 'ready') return 'Pronto para retirada'
    if (status === 'delivered') return 'Retirado'
  }
  return ORDER_STATUS_LABEL[status]
}

/** Etapas do pedido; se o pedido não passou por "pending_payment" (dinheiro), a etapa é omitida. */
export function buildTimeline(order: Order): TimelineStep[] {
  if (order.status === 'cancelled') {
    const cancelledAt = order.history.find((h) => h.status === 'cancelled')?.at
    const done = order.history
      .filter((h) => h.status !== 'cancelled')
      .map<TimelineStep>((h) => ({
        status: h.status,
        label: statusLabel(order, h.status),
        state: 'done',
        at: h.at,
      }))
    return [
      ...done,
      {
        status: 'cancelled',
        label: ORDER_STATUS_LABEL.cancelled,
        state: 'current',
        at: cancelledAt,
      },
    ]
  }
  const passedPayment = order.history.some((h) => h.status === 'pending_payment')
  const flow = (order.delivery.type === 'pickup' ? PICKUP_FLOW : DELIVERY_FLOW).filter(
    (s) => s !== 'pending_payment' || passedPayment,
  )
  const idx = flow.indexOf(order.status)
  return flow.map((status, i) => ({
    status,
    label: statusLabel(order, status),
    state: i < idx ? 'done' : i === idx ? 'current' : 'upcoming',
    at: [...order.history].reverse().find((h) => h.status === status)?.at,
  }))
}

// ------------------------------------------------------------------ Previsão e cancelamento

/** Previsão de entrega (ISO) ou `null` se pedido finalizado/cancelado. */
export function estimateEta(order: Order): ISODateTime | null {
  if (order.status === 'delivered' || order.status === 'cancelled') return null
  const minutes = order.delivery.etaMinutes ?? (order.delivery.type === 'pickup' ? 20 : 45)
  return new Date(new Date(order.createdAt).getTime() + minutes * 60_000).toISOString()
}

/** O cliente só cancela antes do preparo começar. */
export function canCustomerCancel(order: Order): boolean {
  return (
    (order.status === 'pending_payment' || order.status === 'received') &&
    canTransition(order.status, 'cancelled')
  )
}

export function canRate(order: Order): boolean {
  return order.status === 'delivered'
}

export function orderTrackingPath(slug: string, orderId: Id): string {
  return `/${slug}/pedido/${orderId}`
}

// ------------------------------------------------------------------ Mensagens ao cliente

export function statusMessage(order: Order, storeName: string, trackingUrl?: string): string {
  const n = `#${order.number}`
  const pickup = order.delivery.type === 'pickup'
  const map: Record<OrderStatus, string> = {
    pending_payment: `Recebemos seu pedido ${n} e estamos aguardando o pagamento.`,
    received: `Seu pedido ${n} foi recebido pela ${storeName}!`,
    preparing: `Seu pedido ${n} está sendo preparado.`,
    ready: pickup
      ? `Seu pedido ${n} está pronto para retirada.`
      : `Seu pedido ${n} está pronto e logo sai para entrega.`,
    out_for_delivery: `Seu pedido ${n} saiu para entrega!`,
    delivered: pickup
      ? `Pedido ${n} retirado. Bom apetite!`
      : `Seu pedido ${n} foi entregue. Bom apetite!`,
    cancelled: `Seu pedido ${n} foi cancelado. Total: ${formatBRL(order.totals.totalCents)}.`,
  }
  return trackingUrl ? `${map[order.status]} Acompanhe: ${trackingUrl}` : map[order.status]
}

/** Normaliza telefone BR para wa.me (55 + DDD + número). */
export function toWhatsAppNumber(phone: string): string {
  const d = onlyDigits(phone)
  return d.startsWith('55') && d.length >= 12 ? d : `55${d}`
}

export function buildWaLink(phone: string, text: string): string {
  return `https://wa.me/${toWhatsAppNumber(phone)}?text=${encodeURIComponent(text)}`
}

export function samePhone(a: string, b: string): boolean {
  const x = onlyDigits(a)
  const y = onlyDigits(b)
  return x.length >= 8 && y.length >= 8 && (x === y || x.endsWith(y) || y.endsWith(x))
}
