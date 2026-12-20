/**
 * Ponte pedidos -> notificações. Enquanto houver uma aba com o painel/rastreio aberta, mudanças de
 * pedido geram (a) notificações internas para a loja e (b) mensagens ao cliente (caixa de saída).
 * No backend real isso é um worker/trigger no servidor: ver README.
 */
import type { Order, OrderEvent, Unsubscribe } from '@/domain'
import { services } from '@/services/container'
import { formatBRL } from '@/utils/format'
import { orderTrackingPath } from './domain'
import { defaultNotifiers, type Notifier } from './notifiers'

export interface BridgeOptions {
  tenantId: string
  slug: string
  storeName: string
  origin?: string
  notifiers?: Notifier[]
}

const key = (o: Order, kind: string) => `/admin/notifications?order=${o.id}&k=${kind}`

async function pushOnce(
  tenantId: string,
  o: Order,
  kind: string,
  input: { type: 'order_created' | 'order_status' | 'payment'; title: string; body: string },
) {
  const link = key(o, kind)
  const existing = await services.notifications.list(tenantId)
  if (existing.some((n) => n.link === link)) return
  await services.notifications.push(tenantId, { ...input, link })
}

/** Processa uma mudança (exportado para testes). `prev` = estado conhecido antes (se houver). */
export async function handleOrderChange(
  opts: BridgeOptions,
  event: OrderEvent,
  prev?: Pick<Order, 'status' | 'payment'>,
) {
  const { order } = event
  const t = opts.tenantId
  if (event.type === 'created') {
    await pushOnce(t, order, 'created', {
      type: 'order_created',
      title: `Novo pedido #${order.number}`,
      body: `${order.customer.name} · ${formatBRL(order.totals.totalCents)}`,
    })
  } else if (event.type === 'updated' && prev) {
    if (prev.payment.status !== 'paid' && order.payment.status === 'paid') {
      await pushOnce(t, order, 'paid', {
        type: 'payment',
        title: `Pagamento confirmado #${order.number}`,
        body: `${formatBRL(order.totals.totalCents)} via ${order.payment.method}`,
      })
    }
    if (prev.status !== order.status) {
      if (order.status === 'cancelled') {
        await pushOnce(t, order, 'cancelled', {
          type: 'order_status',
          title: `Pedido #${order.number} cancelado`,
          body: `Cliente: ${order.customer.name}`,
        })
      }
    }
  }
  // Mensagens ao cliente em todo status novo (idempotente por pedido+status+canal).
  if (event.type === 'created' || (prev && prev.status !== order.status)) {
    const trackingUrl = `${opts.origin ?? ''}${orderTrackingPath(opts.slug, order.id)}`
    await Promise.all(
      (opts.notifiers ?? defaultNotifiers).map((n) =>
        n.notify({ order, storeName: opts.storeName, trackingUrl }),
      ),
    )
  }
}

export async function startNotificationBridge(opts: BridgeOptions): Promise<Unsubscribe> {
  const known = new Map<string, Pick<Order, 'status' | 'payment'>>()
  for (const o of await services.orders.list(opts.tenantId))
    known.set(o.id, { status: o.status, payment: o.payment })
  return services.orders.subscribe(opts.tenantId, (event) => {
    const prev = known.get(event.order.id)
    known.set(event.order.id, { status: event.order.status, payment: event.order.payment })
    void handleOrderChange(opts, event, prev).catch(() => {})
  })
}

const active = new Map<string, Promise<Unsubscribe>>()

/** Uma única ponte por loja nesta aba (várias telas podem chamar). Retorna função de parada. */
export function ensureBridge(opts: BridgeOptions): () => void {
  if (!active.has(opts.tenantId)) active.set(opts.tenantId, startNotificationBridge(opts))
  return () => {
    const p = active.get(opts.tenantId)
    active.delete(opts.tenantId)
    void p?.then((off) => off())
  }
}
