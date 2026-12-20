/**
 * Adaptadores de notificação ao CLIENTE. Os MOCKS apenas registram na caixa de saída
 * (nada é enviado). Trocar por implementações HTTP/API = mesma interface `Notifier`.
 */
import type { Order } from '@/domain'
import { buildWaLink, statusMessage } from './domain'
import type { OutboxMessage } from './domain'
import { outboxService } from './service'

export interface NotifyContext {
  order: Order
  storeName: string
  trackingUrl?: string
}

export interface Notifier {
  readonly channel: 'whatsapp' | 'email'
  /** Retorna `null` quando o cliente não tem o contato necessário. */
  notify(ctx: NotifyContext): Promise<OutboxMessage | null>
}

export const WhatsAppNotifier: Notifier = {
  channel: 'whatsapp',
  async notify({ order, storeName, trackingUrl }) {
    const phone = order.customer.phone
    if (!phone) return null
    const body = statusMessage(order, storeName, trackingUrl)
    return outboxService.record(order.tenantId, {
      channel: 'whatsapp',
      to: phone,
      body,
      orderId: order.id,
      status: order.status,
      link: buildWaLink(phone, body),
    })
  },
}

export const EmailNotifier: Notifier = {
  channel: 'email',
  async notify({ order, storeName, trackingUrl }) {
    const email = order.customer.email
    if (!email) return null
    return outboxService.record(order.tenantId, {
      channel: 'email',
      to: email,
      subject: `${storeName}: pedido #${order.number}`,
      body: statusMessage(order, storeName, trackingUrl),
      orderId: order.id,
      status: order.status,
    })
  },
}

export const defaultNotifiers: Notifier[] = [WhatsAppNotifier, EmailNotifier]
