import type { Coupon, CouponType } from '@/domain'
import { parseBRLToCents } from '@/utils/format'

/** Estado textual do formulário (tudo string/boolean para v-model). */
export interface CouponFormState {
  id?: string
  code: string
  description: string
  type: CouponType
  value: string
  minOrder: string
  maxUses: string
  perCustomerLimit: string
  startsAt: string
  expiresAt: string
  weekdays: number[]
  startTime: string
  endTime: string
  categoryIds: string[]
  firstOrderOnly: boolean
  active: boolean
}

export type CouponDraft = Omit<Coupon, 'tenantId' | 'usedCount' | 'id'> & { id?: string }

export const formatCentsInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',')

const optInt = (s: string): number | undefined | null => {
  const t = s.trim()
  if (!t) return undefined
  return /^\d+$/.test(t) ? Number(t) : null
}

/** Converte o formulário em rascunho de cupom, ou devolve erros por campo (em português). */
export function formToDraft(f: CouponFormState): CouponDraft | { errors: Record<string, string> } {
  const errors: Record<string, string> = {}
  const code = f.code.trim().toUpperCase()
  if (!code) errors.code = 'Informe o código.'
  else if (!/^[A-Z0-9_-]{3,20}$/.test(code))
    errors.code = 'Use de 3 a 20 caracteres: letras sem acento, números, - ou _.'

  let value = 0
  if (f.type === 'percent') {
    const n = Number(f.value)
    if (!Number.isInteger(n) || n < 1 || n > 100)
      errors.value = 'Informe um percentual inteiro de 1 a 100.'
    else value = n
  } else if (f.type === 'fixed') {
    const c = parseBRLToCents(f.value)
    if (!Number.isFinite(c) || c < 1) errors.value = 'Informe um valor maior que zero.'
    else value = c
  }

  let minOrderCents = 0
  if (f.minOrder.trim()) {
    const c = parseBRLToCents(f.minOrder)
    if (!Number.isFinite(c) || c < 0) errors.minOrder = 'Valor mínimo inválido.'
    else minOrderCents = c
  }

  const maxUses = optInt(f.maxUses)
  if (maxUses === null || maxUses === 0)
    errors.maxUses = 'Informe um número inteiro maior que zero.'
  const perCustomerLimit = optInt(f.perCustomerLimit)
  if (perCustomerLimit === null || perCustomerLimit === 0)
    errors.perCustomerLimit = 'Informe um número inteiro maior que zero.'

  const startsAt = f.startsAt ? new Date(`${f.startsAt}T00:00:00`).toISOString() : undefined
  const expiresAt = f.expiresAt ? new Date(`${f.expiresAt}T23:59:59`).toISOString() : undefined
  if (startsAt && expiresAt && expiresAt <= startsAt)
    errors.expiresAt = 'A data final deve ser depois da inicial.'

  if (Boolean(f.startTime) !== Boolean(f.endTime))
    errors.time = 'Preencha os dois horários ou nenhum.'
  else if (f.startTime && f.startTime === f.endTime)
    errors.time = 'Os horários não podem ser iguais.'

  if (Object.keys(errors).length) return { errors }
  return {
    id: f.id,
    code,
    description: f.description.trim() || undefined,
    type: f.type,
    value,
    minOrderCents,
    maxUses: maxUses ?? undefined,
    perCustomerLimit: perCustomerLimit ?? undefined,
    startsAt,
    expiresAt,
    weekdays: f.weekdays.length ? [...f.weekdays].sort() : undefined,
    startTime: f.startTime || undefined,
    endTime: f.endTime || undefined,
    categoryIds: f.categoryIds.length ? [...f.categoryIds] : undefined,
    firstOrderOnly: f.firstOrderOnly || undefined,
    active: f.active,
  }
}
