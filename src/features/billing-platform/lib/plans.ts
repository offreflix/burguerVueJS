import type { BillingInterval, Invoice, Plan, PlanLimits, Subscription } from '@/domain'

const DAY = 86_400_000
export const TRIAL_DAYS = 14
export const ANNUAL_DISCOUNT = 0.2

/** Preço total do ciclo em centavos. Anual sem preço explícito = 12 meses com 20% off. */
export function cyclePriceCents(plan: Plan, interval: BillingInterval): number {
  if (interval === 'month') return plan.priceCents
  return plan.yearlyPriceCents ?? Math.round(plan.priceCents * 12 * (1 - ANNUAL_DISCOUNT))
}

/** Valor mensal equivalente (anual dividido por 12) para exibir "R$ x/mês". */
export function monthlyEquivalentCents(plan: Plan, interval: BillingInterval): number {
  return interval === 'month' ? plan.priceCents : Math.round(cyclePriceCents(plan, 'year') / 12)
}

/** Economia anual (centavos) vs. pagar 12 meses. */
export function annualSavingsCents(plan: Plan): number {
  return Math.max(0, plan.priceCents * 12 - cyclePriceCents(plan, 'year'))
}

/** Dias inteiros restantes até `iso` (mínimo 0). */
export function daysUntil(iso: string | undefined, now = Date.now()): number {
  if (!iso) return 0
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now) / DAY))
}

export function trialDaysLeft(sub: Subscription | null, now = Date.now()): number | null {
  if (sub?.status !== 'trialing' || !sub.trialEndsAt) return null
  return daysUntil(sub.trialEndsAt, now)
}

export const SUBSCRIPTION_LABEL: Record<Subscription['status'], string> = {
  trialing: 'Em teste',
  active: 'Ativa',
  past_due: 'Pagamento pendente',
  canceled: 'Cancelada',
}
export const SUBSCRIPTION_TONE: Record<
  Subscription['status'],
  'primary' | 'success' | 'warning' | 'danger'
> = { trialing: 'primary', active: 'success', past_due: 'danger', canceled: 'warning' }

export const INVOICE_LABEL: Record<Invoice['status'], string> = {
  open: 'Em aberto',
  paid: 'Paga',
  void: 'Cancelada',
}
export const INVOICE_TONE: Record<Invoice['status'], 'warning' | 'success' | 'neutral'> = {
  open: 'warning',
  paid: 'success',
  void: 'neutral',
}

export type LimitKey = keyof PlanLimits
export const LIMIT_LABEL: Record<LimitKey, string> = {
  products: 'Produtos',
  ordersPerMonth: 'Pedidos no mês',
  staff: 'Usuários',
}

export interface UsageItem {
  key: LimitKey
  label: string
  used: number
  /** `null` = ilimitado. */
  limit: number | null
  /** 0..100 (0 se ilimitado). */
  percent: number
  state: 'ok' | 'warning' | 'full'
}

export function buildUsage(limits: PlanLimits, used: Record<LimitKey, number>): UsageItem[] {
  return (Object.keys(LIMIT_LABEL) as LimitKey[]).map((key) => {
    const limit = limits[key]
    const percent = limit === null ? 0 : limit <= 0 ? 100 : Math.min(100, (used[key] / limit) * 100)
    const state =
      limit === null ? 'ok' : used[key] >= limit ? 'full' : percent >= 80 ? 'warning' : 'ok'
    return { key, label: LIMIT_LABEL[key], used: used[key], limit, percent, state }
  })
}

/** Texto do limite ("1.000" ou "Ilimitado"). */
export function limitText(limit: number | null): string {
  return limit === null ? 'Ilimitado' : limit.toLocaleString('pt-BR')
}

/** Início do mês corrente (ISO) para contar pedidos do período. */
export function startOfMonthISO(now = new Date()): string {
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
}

/**
 * Plano que vale AGORA: teste expirado ou assinatura cancelada/vencida caem no plano mais barato
 * (grátis). Sem assinatura, também. `plans` deve vir ordenado ou não — ordenamos aqui.
 */
export function effectivePlan(
  plans: Plan[],
  sub: Subscription | null,
  now = Date.now(),
): Plan | null {
  const sorted = [...plans].filter((p) => p.active).sort((a, b) => a.priceCents - b.priceCents)
  const free = sorted[0] ?? null
  if (!sub) return free
  const own = plans.find((p) => p.id === sub.planId) ?? null
  if (sub.status === 'canceled') return free
  if (sub.status === 'trialing' && sub.trialEndsAt && new Date(sub.trialEndsAt).getTime() < now)
    return free
  if (sub.cancelAtPeriodEnd && new Date(sub.currentPeriodEnd).getTime() < now) return free
  return own ?? free
}
