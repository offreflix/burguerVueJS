import type { Promotion, PromotionDraft } from '@/domain'
import { ApiError } from '@/utils/errors'
import type { PromotionService } from '../contracts'
import { scopeToTenant } from './collection'
import { promotionsCol } from './db'

const promos = (t: string) => scopeToTenant(promotionsCol(), t)

function fail(message: string): never {
  throw new ApiError(message, 400, 'VALIDATION')
}

/** Valida o rascunho de uma promoção (mensagens em português). Lança `ApiError` 400. */
export function assertValidPromotionDraft(p: PromotionDraft): void {
  if (!p.name?.trim()) fail('Informe o nome da promoção.')
  if (p.name.trim().length > 80) fail('O nome deve ter até 80 caracteres.')
  if (!Array.isArray(p.productIds) || p.productIds.length === 0)
    fail('Selecione ao menos um produto.')
  if (new Set(p.productIds).size !== p.productIds.length) fail('Produtos repetidos na promoção.')
  if (p.kind === 'buy_x_pay_y') {
    if (!Number.isInteger(p.buy) || p.buy < 2) fail('"Leve" deve ser um inteiro de pelo menos 2.')
    if (!Number.isInteger(p.pay) || p.pay < 1) fail('"Pague" deve ser um inteiro de pelo menos 1.')
    if (p.pay >= p.buy) fail('"Pague" deve ser menor que "Leve".')
  } else if (p.kind === 'combo') {
    if (p.productIds.length < 2) fail('O combo precisa de pelo menos 2 produtos.')
    if (!Number.isInteger(p.comboPriceCents) || p.comboPriceCents < 1)
      fail('O preço do combo deve ser maior que R$ 0,00.')
  } else fail('Tipo de promoção inválido.')
  const t = (iso?: string) => (iso ? new Date(iso).getTime() : undefined)
  if ((p.startsAt && Number.isNaN(t(p.startsAt))) || (p.expiresAt && Number.isNaN(t(p.expiresAt))))
    fail('Data de vigência inválida.')
  if (p.startsAt && p.expiresAt && t(p.expiresAt)! <= t(p.startsAt)!)
    fail('A data de término deve ser posterior à de início.')
}

/** Ativa e dentro da vigência. */
export function isPromotionLive(p: Promotion, now: Date = new Date()): boolean {
  const iso = now.toISOString()
  return p.active && !(p.startsAt && iso < p.startsAt) && !(p.expiresAt && iso > p.expiresAt)
}

export function createPromotionMock(): PromotionService {
  return {
    list: async (tenantId) =>
      (await promos(tenantId).list()).sort((a, b) => a.name.localeCompare(b.name)),

    listActive: async (tenantId, now) =>
      (await promos(tenantId).list((p) => isPromotionLive(p, now))).sort((a, b) =>
        a.id.localeCompare(b.id),
      ),

    async save(tenantId, draft) {
      assertValidPromotionDraft(draft)
      const c = promos(tenantId)
      const clean = { ...draft, name: draft.name.trim() } as Promotion
      if (draft.id && (await c.get(draft.id))) return c.update(draft.id, clean)
      return c.insert(clean)
    },

    remove: (tenantId, id) => promos(tenantId).remove(id),
  }
}
