import type { Order, OrderStatus } from '@/domain'
import { ORDER_STATUS_LABEL } from '@/domain'

/** Colunas do quadro, na ordem do fluxo. */
export const BOARD_STATUSES: readonly OrderStatus[] = [
  'pending_payment',
  'received',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'cancelled',
]

/** Pedidos nesses status contam como "em andamento" (têm cronômetro e alerta de atraso). */
export const ACTIVE_STATUSES: readonly OrderStatus[] = ['received', 'preparing', 'ready']

/** Atraso padrão (minutos) quando o pedido não traz ETA. */
export const DEFAULT_LATE_MINUTES = 30

/** Rótulo da ação que avança o pedido para o status `to`. */
export const ADVANCE_LABEL: Partial<Record<OrderStatus, string>> = {
  received: 'Aceitar pedido',
  preparing: 'Iniciar preparo',
  ready: 'Marcar pronto',
  out_for_delivery: 'Saiu para entrega',
  delivered: 'Marcar entregue',
}

/** Próximo status "natural" do pedido (retirada pula a entrega), ou `null` se não houver. */
export function nextStatus(order: Pick<Order, 'status' | 'delivery'>): OrderStatus | null {
  switch (order.status) {
    case 'pending_payment':
      return 'received'
    case 'received':
      return 'preparing'
    case 'preparing':
      return 'ready'
    case 'ready':
      return order.delivery.type === 'delivery' ? 'out_for_delivery' : 'delivered'
    case 'out_for_delivery':
      return 'delivered'
    default:
      return null
  }
}

export function elapsedMinutes(order: Pick<Order, 'createdAt'>, now: number): number {
  const start = new Date(order.createdAt).getTime()
  if (Number.isNaN(start)) return 0
  return Math.max(0, Math.floor((now - start) / 60_000))
}

export function formatElapsed(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

export function lateThreshold(order: Pick<Order, 'delivery'>): number {
  return order.delivery.etaMinutes && order.delivery.etaMinutes > 0
    ? order.delivery.etaMinutes
    : DEFAULT_LATE_MINUTES
}

export function isLate(order: Order, now: number): boolean {
  return ACTIVE_STATUSES.includes(order.status) && elapsedMinutes(order, now) > lateThreshold(order)
}

export interface BoardFilters {
  query: string
  type: '' | 'delivery' | 'pickup'
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Busca por número, cliente, telefone ou nome de item; filtra também por tipo de entrega. */
export function filterOrders(orders: readonly Order[], filters: BoardFilters): Order[] {
  const q = normalize(filters.query.trim().replace(/^#/, ''))
  return orders.filter((o) => {
    if (filters.type && o.delivery.type !== filters.type) return false
    if (!q) return true
    const haystack = normalize(
      [String(o.number), o.customer.name, o.customer.phone, ...o.items.map((i) => i.name)].join(
        ' ',
      ),
    )
    return haystack.includes(q)
  })
}

/** Agrupa por status; dentro de cada coluna, o mais antigo primeiro (fila), exceto finalizados. */
export function groupByStatus(orders: readonly Order[]): Record<OrderStatus, Order[]> {
  const groups = Object.fromEntries(BOARD_STATUSES.map((s) => [s, [] as Order[]])) as Record<
    OrderStatus,
    Order[]
  >
  for (const o of orders) groups[o.status].push(o)
  for (const s of BOARD_STATUSES) {
    const finished = s === 'delivered' || s === 'cancelled'
    groups[s].sort((a, b) =>
      finished ? b.updatedAt.localeCompare(a.updatedAt) : a.createdAt.localeCompare(b.createdAt),
    )
  }
  return groups
}

export function statusTone(
  status: OrderStatus,
): 'neutral' | 'primary' | 'success' | 'warning' | 'danger' {
  switch (status) {
    case 'received':
      return 'primary'
    case 'preparing':
    case 'pending_payment':
      return 'warning'
    case 'ready':
    case 'delivered':
      return 'success'
    case 'cancelled':
      return 'danger'
    default:
      return 'neutral'
  }
}

export const statusLabel = (s: OrderStatus) => ORDER_STATUS_LABEL[s]

export const PAYMENT_LABEL: Record<string, string> = {
  pix: 'Pix',
  card: 'Cartão',
  cash: 'Dinheiro',
}
