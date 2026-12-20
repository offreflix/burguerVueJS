import { ApiError } from '@/utils/errors'
import type { CouponService } from '../contracts'
import { scopeToTenant } from './collection'
import { couponsCol } from './db'

const coupons = (t: string) => scopeToTenant(couponsCol(), t)

// TODO(agent-8): promos-reports — cupom por produto/categoria, primeira compra, limite por cliente.
export function createCouponMock(): CouponService {
  const findByCode = async (tenantId: string, code: string) =>
    (await coupons(tenantId).list((c) => c.code === code.trim().toUpperCase()))[0]

  return {
    list: (tenantId) => coupons(tenantId).list(),

    async save(tenantId, coupon) {
      const c = coupons(tenantId)
      const code = coupon.code.trim().toUpperCase()
      const dup = (await c.list((x) => x.code === code && x.id !== coupon.id)).length > 0
      if (dup) throw new ApiError('Já existe um cupom com este código.', 409, 'CONFLICT')
      if (coupon.id && (await c.get(coupon.id))) return c.update(coupon.id, { ...coupon, code })
      return c.insert({ ...coupon, code, usedCount: 0 })
    },

    remove: (tenantId, id) => coupons(tenantId).remove(id),

    async validate(tenantId, code, subtotalCents) {
      const coupon = await findByCode(tenantId, code)
      const invalid = (reason: string) => ({ valid: false, discountCents: 0, reason })
      const nowIso = new Date().toISOString()
      if (!coupon || !coupon.active) return invalid('Cupom inválido.')
      if (coupon.startsAt && nowIso < coupon.startsAt)
        return invalid('Cupom ainda não está válido.')
      if (coupon.expiresAt && nowIso > coupon.expiresAt) return invalid('Cupom expirado.')
      if (coupon.maxUses !== undefined && coupon.usedCount >= coupon.maxUses)
        return invalid('Cupom esgotado.')
      if (subtotalCents < coupon.minOrderCents)
        return invalid('Pedido abaixo do valor mínimo do cupom.')
      const raw =
        coupon.type === 'percent' ? Math.round((subtotalCents * coupon.value) / 100) : coupon.value
      return { valid: true, discountCents: Math.min(raw, subtotalCents), coupon }
    },

    async redeem(tenantId, code) {
      const coupon = await findByCode(tenantId, code)
      if (!coupon) throw new ApiError('Cupom não encontrado.', 404, 'NOT_FOUND')
      await coupons(tenantId).update(coupon.id, { usedCount: coupon.usedCount + 1 })
    },
  }
}
