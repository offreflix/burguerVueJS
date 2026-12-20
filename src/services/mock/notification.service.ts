import type { NotificationService } from '../contracts'
import { scopeToTenant } from './collection'
import { notificationsCol } from './db'

const notes = (t: string) => scopeToTenant(notificationsCol(), t)

// TODO(agent-6/7): kitchen/tracking — som/alerta de novo pedido, push do navegador (Notification API),
// WhatsApp/e-mail via backend. Aqui apenas persistência + realtime.
export function createNotificationMock(): NotificationService {
  return {
    async list(tenantId, opts) {
      const list = await notes(tenantId).list(
        (n) =>
          (!opts?.userId || !n.userId || n.userId === opts.userId) &&
          (!opts?.unreadOnly || !n.read),
      )
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },

    push: (tenantId, input) =>
      notes(tenantId).insert({
        ...input,
        tenantId,
        read: false,
        createdAt: new Date().toISOString(),
      }),

    async markRead(tenantId, id) {
      await notes(tenantId).update(id, { read: true })
    },

    async markAllRead(tenantId, userId) {
      const unread = await notes(tenantId).list(
        (n) => !n.read && (!userId || !n.userId || n.userId === userId),
      )
      await Promise.all(unread.map((n) => notes(tenantId).update(n.id, { read: true })))
    },

    subscribe: (tenantId, cb) =>
      notes(tenantId).subscribe((e) => {
        if (e.type === 'created') cb(e.item)
      }),
  }
}
