import type { NotificationService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createNotificationHttp(_client?: HttpClient): NotificationService {
  return notImplementedService<NotificationService>({
    list: 'GET /tenants/:tenantId/notifications?userId=&unreadOnly=',
    push: 'POST /tenants/:tenantId/notifications',
    markRead: 'PATCH /tenants/:tenantId/notifications/:id/read',
    markAllRead: 'POST /tenants/:tenantId/notifications/read-all',
    subscribe: 'SSE /tenants/:tenantId/notifications/stream',
  })
}
