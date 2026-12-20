import type { Coupon, CouponContext, CouponValidation } from '@/domain'
import { formatBRL, formatDate } from '@/utils/format'
import { ApiError } from '@/utils/errors'
import type { CouponService } from '../contracts'
import { scopeToTenant } from './collection'
import { couponsCol, ordersCol } from './db'

const coupons = (t: string) => scopeToTenant(couponsCol(), t)

const WEEKDAY_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const CODE_RE = /^[A-Z0-9_-]{3,20}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

/** Normaliza identificador de cliente: e-mail em minúsculas ou telefone só com dígitos. */
export function normalizeCustomerKey(raw?: string): string | undefined {
  const v = raw?.trim()
  if (!v) return undefined
  return v.includes('@') ? v.toLowerCase() : v.replace(/\D/g, '') || undefined
}

function fail(message: string): never {
  throw new ApiError(message, 400, 'VALIDATION')
}

/** Valida os campos de um cupom ao salvar (mensagens em português). Lança `ApiError` 400. */
export function assertValidCouponDraft(c: Omit<Coupon, 'id' | 'tenantId' | 'usedCount'>): void {
  const code = c.code?.trim().toUpperCase() ?? ''
  if (!code) fail('Informe o código do cupom.')
  if (!CODE_RE.test(code))
    fail('O código deve ter de 3 a 20 caracteres: letras sem acento, números, hífen ou _.')
  if (c.type === 'percent') {
    if (!Number.isInteger(c.value) || c.value < 1 || c.value > 100)
      fail('O desconto percentual deve ser um número inteiro entre 1 e 100.')
  } else if (c.type === 'fixed') {
    if (!Number.isInteger(c.value) || c.value < 1)
      fail('O desconto fixo deve ser maior que R$ 0,00.')
  } else if (c.type !== 'free_shipping') fail('Tipo de cupom inválido.')
  if (!Number.isInteger(c.minOrderCents) || c.minOrderCents < 0)
    fail('O valor mínimo do pedido não pode ser negativo.')
  if (c.maxUses !== undefined && (!Number.isInteger(c.maxUses) || c.maxUses < 1))
    fail('O limite total de usos deve ser de pelo menos 1.')
  if (
    c.perCustomerLimit !== undefined &&
    (!Number.isInteger(c.perCustomerLimit) || c.perCustomerLimit < 1)
  )
    fail('O limite por cliente deve ser de pelo menos 1.')
  if (c.maxUses !== undefined && c.perCustomerLimit !== undefined && c.perCustomerLimit > c.maxUses)
    fail('O limite por cliente não pode superar o limite total de usos.')
  const t = (iso?: string) => (iso ? new Date(iso).getTime() : undefined)
  if ((c.startsAt && Number.isNaN(t(c.startsAt))) || (c.expiresAt && Number.isNaN(t(c.expiresAt))))
    fail('Data de validade inválida.')
  if (c.startsAt && c.expiresAt && t(c.expiresAt)! <= t(c.startsAt)!)
    fail('A data de término deve ser posterior à de início.')
  if (c.weekdays?.some((d) => !Number.isInteger(d) || d < 0 || d > 6))
    fail('Dia da semana inválido.')
  if (Boolean(c.startTime) !== Boolean(c.endTime))
    fail('Informe o horário inicial e o final (ou nenhum dos dois).')
  if ((c.startTime && !TIME_RE.test(c.startTime)) || (c.endTime && !TIME_RE.test(c.endTime)))
    fail('Horário inválido (use HH:MM).')
  if (c.startTime && c.startTime === c.endTime)
    fail('Horário inicial e final não podem ser iguais.')
}

/** Regras puras de validação (exportada para testes e para reuso no backend/stores). */
export function evaluateCoupon(
  coupon: Coupon | undefined,
  subtotalCents: number,
  ctx: CouponContext = {},
  opts: { hasPriorOrder?: boolean } = {},
): CouponValidation {
  const invalid = (reason: string): CouponValidation => ({ valid: false, discountCents: 0, reason })
  if (!coupon) return invalid('Cupom não encontrado. Confira o código digitado.')
  if (!coupon.active) return invalid('Este cupom está desativado.')

  const now = ctx.now ?? new Date()
  const nowIso = now.toISOString()
  if (coupon.startsAt && nowIso < coupon.startsAt)
    return invalid(`Este cupom só vale a partir de ${formatDate(coupon.startsAt)}.`)
  if (coupon.expiresAt && nowIso > coupon.expiresAt)
    return invalid(`Este cupom expirou em ${formatDate(coupon.expiresAt)}.`)

  if (coupon.weekdays?.length && !coupon.weekdays.includes(now.getDay()))
    return invalid(
      `Este cupom só vale ${[...coupon.weekdays]
        .sort()
        .map((d) => WEEKDAY_SHORT[d])
        .join(', ')}.`,
    )

  if (coupon.startTime && coupon.endTime) {
    const cur = now.getHours() * 60 + now.getMinutes()
    const a = toMinutes(coupon.startTime)
    const b = toMinutes(coupon.endTime)
    const inside = a < b ? cur >= a && cur < b : cur >= a || cur < b
    if (!inside) return invalid(`Este cupom só vale das ${coupon.startTime} às ${coupon.endTime}.`)
  }

  if (coupon.maxUses !== undefined && coupon.usedCount >= coupon.maxUses)
    return invalid('Este cupom esgotou.')

  const key = normalizeCustomerKey(ctx.customerKey)
  if (coupon.perCustomerLimit !== undefined) {
    if (!key) return invalid('Informe seu telefone ou e-mail para usar este cupom.')
    if ((coupon.usedBy?.[key] ?? 0) >= coupon.perCustomerLimit)
      return invalid(
        coupon.perCustomerLimit === 1
          ? 'Você já usou este cupom.'
          : `Você já atingiu o limite de ${coupon.perCustomerLimit} usos deste cupom.`,
      )
  }
  if (coupon.firstOrderOnly) {
    if (!key) return invalid('Informe seu telefone ou e-mail para usar este cupom.')
    if (opts.hasPriorOrder) return invalid('Este cupom é válido apenas na primeira compra.')
  }

  if (subtotalCents < coupon.minOrderCents)
    return invalid(
      `Pedido mínimo de ${formatBRL(coupon.minOrderCents)} para este cupom (faltam ${formatBRL(coupon.minOrderCents - subtotalCents)}).`,
    )

  if (coupon.type === 'free_shipping') {
    if (ctx.deliveryType === 'pickup') return invalid('Frete grátis vale apenas para entrega.')
    const fee = Math.max(0, ctx.deliveryFeeCents ?? 0)
    return { valid: true, discountCents: fee, coupon, freeShipping: true }
  }

  // Base elegível: com categorias restritas e subtotais conhecidos, só as categorias do cupom.
  let base = subtotalCents
  if (coupon.categoryIds?.length && ctx.categorySubtotals) {
    base = coupon.categoryIds.reduce((s, id) => s + (ctx.categorySubtotals?.[id] ?? 0), 0)
    if (base <= 0) return invalid('Este cupom não vale para os itens do seu carrinho.')
  }
  const raw = coupon.type === 'percent' ? Math.round((base * coupon.value) / 100) : coupon.value
  return { valid: true, discountCents: Math.max(0, Math.min(raw, base)), coupon }
}

export function createCouponMock(): CouponService {
  const findByCode = async (tenantId: string, code: string) =>
    (await coupons(tenantId).list((c) => c.code === code.trim().toUpperCase()))[0]

  const hasPriorOrder = (tenantId: string, key?: string) =>
    !!key &&
    ordersCol()
      .readAll()
      .some(
        (o) =>
          o.tenantId === tenantId &&
          o.status !== 'cancelled' &&
          (normalizeCustomerKey(o.customer.phone) === key ||
            normalizeCustomerKey(o.customer.email) === key),
      )

  return {
    list: async (tenantId) =>
      (await coupons(tenantId).list()).sort((a, b) => a.code.localeCompare(b.code)),

    async save(tenantId, coupon) {
      assertValidCouponDraft(coupon)
      const c = coupons(tenantId)
      const code = coupon.code.trim().toUpperCase()
      const dup = (await c.list((x) => x.code === code && x.id !== coupon.id)).length > 0
      if (dup) throw new ApiError('Já existe um cupom com este código.', 409, 'CONFLICT')
      const clean: typeof coupon = {
        ...coupon,
        code,
        value: coupon.type === 'free_shipping' ? 0 : coupon.value,
      }
      if (coupon.id && (await c.get(coupon.id))) return c.update(coupon.id, clean)
      return c.insert({ ...clean, usedCount: 0 })
    },

    remove: (tenantId, id) => coupons(tenantId).remove(id),

    async validate(tenantId, code, subtotalCents, ctx) {
      if (!code.trim())
        return { valid: false, discountCents: 0, reason: 'Informe o código do cupom.' }
      const coupon = await findByCode(tenantId, code)
      const key = normalizeCustomerKey(ctx?.customerKey)
      return evaluateCoupon(coupon, subtotalCents, ctx, {
        hasPriorOrder: coupon?.firstOrderOnly ? hasPriorOrder(tenantId, key) : false,
      })
    },

    async redeem(tenantId, code, customerKey) {
      const coupon = await findByCode(tenantId, code)
      if (!coupon) throw new ApiError('Cupom não encontrado.', 404, 'NOT_FOUND')
      if (coupon.maxUses !== undefined && coupon.usedCount >= coupon.maxUses)
        throw new ApiError('Este cupom esgotou.', 409, 'CONFLICT')
      const key = normalizeCustomerKey(customerKey)
      const usedBy = { ...coupon.usedBy }
      if (key) {
        if (coupon.perCustomerLimit !== undefined && (usedBy[key] ?? 0) >= coupon.perCustomerLimit)
          throw new ApiError('Limite de usos por cliente atingido.', 409, 'CONFLICT')
        usedBy[key] = (usedBy[key] ?? 0) + 1
      }
      await coupons(tenantId).update(coupon.id, { usedCount: coupon.usedCount + 1, usedBy })
    },
  }
}
