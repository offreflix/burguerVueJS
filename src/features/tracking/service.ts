/**
 * Serviços MOCK exclusivos da feature (coleções aditivas): avaliações e caixa de saída de mensagens.
 * Backend real: ver README (POST /orders/:id/rating, WhatsApp Business API / e-mail transacional).
 */
import { createCollection, scopeToTenant, type Collection } from '@/services/mock/collection'
import type { Id, Unsubscribe } from '@/domain'
import { ApiError } from '@/utils/errors'
import type { OrderRating, OutboxChannel, OutboxMessage } from './domain'

let ratingsCache: Collection<OrderRating> | null = null
let outboxCache: Collection<OutboxMessage> | null = null
const ratingsCol = () => (ratingsCache ??= createCollection<OrderRating>('tracking-ratings'))
const outboxCol = () => (outboxCache ??= createCollection<OutboxMessage>('tracking-outbox'))

/** Descarta as instâncias em memória (use após `resetMockData()` em testes). */
export function resetTrackingCache() {
  ratingsCache = null
  outboxCache = null
}

export interface RatingService {
  /** GET /tenants/:t/orders/:orderId/rating */
  get(tenantId: Id, orderId: Id): Promise<OrderRating | null>
  /** POST /tenants/:t/orders/:orderId/rating (uma por pedido) */
  rate(tenantId: Id, orderId: Id, stars: number, comment?: string): Promise<OrderRating>
}

export interface OutboxService {
  list(tenantId: Id): Promise<OutboxMessage[]>
  record(
    tenantId: Id,
    msg: Omit<OutboxMessage, 'id' | 'tenantId' | 'createdAt'>,
  ): Promise<OutboxMessage>
  subscribe(tenantId: Id, cb: (m: OutboxMessage) => void): Unsubscribe
}

export const ratingService: RatingService = {
  async get(tenantId, orderId) {
    const [r] = await scopeToTenant(ratingsCol(), tenantId).list((x) => x.orderId === orderId)
    return r ?? null
  },
  async rate(tenantId, orderId, stars, comment) {
    if (!Number.isInteger(stars) || stars < 1 || stars > 5)
      throw new ApiError('A nota deve ser de 1 a 5.', 400, 'VALIDATION')
    const col = scopeToTenant(ratingsCol(), tenantId)
    if ((await col.list((x) => x.orderId === orderId)).length)
      throw new ApiError('Este pedido já foi avaliado.', 409, 'CONFLICT')
    return col.insert({
      orderId,
      stars,
      comment: comment?.trim() || undefined,
      createdAt: new Date().toISOString(),
    })
  },
}

export const outboxService: OutboxService = {
  async list(tenantId) {
    const list = await scopeToTenant(outboxCol(), tenantId).list()
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },
  /** Idempotente por (orderId, status, channel): chamadas repetidas devolvem o registro existente. */
  async record(tenantId, msg) {
    const col = scopeToTenant(outboxCol(), tenantId)
    const [dup] = await col.list(
      (m) => m.orderId === msg.orderId && m.status === msg.status && m.channel === msg.channel,
    )
    if (dup) return dup
    return col.insert({ ...msg, createdAt: new Date().toISOString() })
  },
  subscribe(tenantId, cb) {
    return scopeToTenant(outboxCol(), tenantId).subscribe((e) => {
      if (e.type === 'created') cb(e.item)
    })
  },
}

export const CHANNEL_LABEL: Record<OutboxChannel, string> = {
  whatsapp: 'WhatsApp',
  email: 'E-mail',
}
