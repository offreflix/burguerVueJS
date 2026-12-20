import type { Promotion, PromotionDraft } from '@/domain'
import { parseBRLToCents } from '@/utils/format'

/** Estado textual do formulário de promoção (tudo string/boolean para v-model). */
export interface PromotionFormState {
  id?: string
  name: string
  kind: 'buy_x_pay_y' | 'combo'
  productIds: string[]
  buy: string
  pay: string
  comboPrice: string
  startsAt: string
  expiresAt: string
  active: boolean
}

export type PromotionFormDraft = PromotionDraft & { id?: string }

export const blankPromotionForm = (): PromotionFormState => ({
  id: undefined,
  name: '',
  kind: 'buy_x_pay_y',
  productIds: [],
  buy: '3',
  pay: '2',
  comboPrice: '',
  startsAt: '',
  expiresAt: '',
  active: true,
})

export const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',')

export function promotionToForm(p: Promotion): PromotionFormState {
  return {
    ...blankPromotionForm(),
    id: p.id,
    name: p.name,
    kind: p.kind,
    productIds: [...p.productIds],
    buy: p.kind === 'buy_x_pay_y' ? String(p.buy) : '3',
    pay: p.kind === 'buy_x_pay_y' ? String(p.pay) : '2',
    comboPrice: p.kind === 'combo' ? centsToInput(p.comboPriceCents) : '',
    startsAt: p.startsAt ? p.startsAt.slice(0, 10) : '',
    expiresAt: p.expiresAt ? p.expiresAt.slice(0, 10) : '',
    active: p.active,
  }
}

const int = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN)

/** Converte o formulário em rascunho, ou devolve erros por campo (em português). */
export function formToPromotionDraft(
  f: PromotionFormState,
): PromotionFormDraft | { errors: Record<string, string> } {
  const errors: Record<string, string> = {}
  const name = f.name.trim()
  if (!name) errors.name = 'Informe o nome da promoção.'
  else if (name.length > 80) errors.name = 'Use até 80 caracteres.'
  if (!f.productIds.length) errors.productIds = 'Selecione ao menos um produto.'

  let buy = 0
  let pay = 0
  let comboPriceCents = 0
  if (f.kind === 'buy_x_pay_y') {
    buy = int(f.buy)
    pay = int(f.pay)
    if (!(buy >= 2)) errors.buy = 'Informe um inteiro de pelo menos 2.'
    if (!(pay >= 1)) errors.pay = 'Informe um inteiro de pelo menos 1.'
    else if (buy >= 2 && pay >= buy) errors.pay = 'Deve ser menor que a quantidade de "Leve".'
  } else {
    if (f.productIds.length === 1) errors.productIds = 'O combo precisa de pelo menos 2 produtos.'
    comboPriceCents = parseBRLToCents(f.comboPrice)
    if (!Number.isFinite(comboPriceCents) || comboPriceCents < 1)
      errors.comboPrice = 'Informe um preço maior que zero.'
  }

  const startsAt = f.startsAt ? new Date(`${f.startsAt}T00:00:00`).toISOString() : undefined
  const expiresAt = f.expiresAt ? new Date(`${f.expiresAt}T23:59:59`).toISOString() : undefined
  if (startsAt && expiresAt && expiresAt <= startsAt)
    errors.expiresAt = 'A data final deve ser depois da inicial.'

  if (Object.keys(errors).length) return { errors }
  const base = {
    id: f.id,
    name,
    productIds: [...f.productIds],
    active: f.active,
    startsAt,
    expiresAt,
  }
  return f.kind === 'buy_x_pay_y'
    ? { ...base, kind: 'buy_x_pay_y', buy, pay }
    : { ...base, kind: 'combo', comboPriceCents }
}

export function promotionSummary(p: Promotion): string {
  return p.kind === 'buy_x_pay_y' ? `Leve ${p.buy}, pague ${p.pay}` : 'Combo'
}
