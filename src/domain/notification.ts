import type { Id, ISODateTime } from './common'

export type NotificationType = 'order_created' | 'order_status' | 'payment' | 'billing' | 'system'

export interface Notification {
  id: Id
  tenantId: Id
  /** Destinatário; ausente = todos da loja. */
  userId?: Id
  type: NotificationType
  title: string
  body: string
  /** Rota interna para abrir ao clicar. */
  link?: string
  read: boolean
  createdAt: ISODateTime
}

export type NewNotification = Pick<Notification, 'type' | 'title' | 'body'> &
  Partial<Pick<Notification, 'userId' | 'link'>>
