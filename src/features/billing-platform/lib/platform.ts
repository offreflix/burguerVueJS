import type { Plan, Subscription, Tenant } from '@/domain'
import { cyclePriceCents } from './plans'

export type StoreHealth = 'ok' | 'trial' | 'delinquent' | 'canceled' | 'suspended'

export interface StoreRow {
  id: string
  name: string
  slug: string
  status: Tenant['status']
  planId: string
  planName: string
  subStatus: Subscription['status'] | null
  /** Receita mensal recorrente da loja (centavos). */
  mrrCents: number
  /** Receita de vendas da loja (GMV, centavos). */
  revenueCents: number
  ordersCount: number
  health: StoreHealth
  createdAt: string
  /** Loja fictícia de demonstração (não existe nos serviços). */
  simulated: boolean
}

export function monthlyRecurring(plan: Plan | undefined, sub: Subscription | null): number {
  if (!plan || sub?.status !== 'active') return 0
  const cents = cyclePriceCents(plan, sub.interval ?? 'month')
  return sub.interval === 'year' ? Math.round(cents / 12) : cents
}

export function healthOf(status: Tenant['status'], sub: Subscription | null): StoreHealth {
  if (status === 'suspended' || status === 'closed') return 'suspended'
  if (sub?.status === 'past_due') return 'delinquent'
  if (sub?.status === 'canceled') return 'canceled'
  if (sub?.status === 'trialing' || status === 'trial') return 'trial'
  return 'ok'
}

export const HEALTH_LABEL: Record<StoreHealth, string> = {
  ok: 'Saudável',
  trial: 'Em teste',
  delinquent: 'Inadimplente',
  canceled: 'Cancelada',
  suspended: 'Suspensa',
}
export const HEALTH_TONE: Record<
  StoreHealth,
  'success' | 'primary' | 'danger' | 'warning' | 'neutral'
> = {
  ok: 'success',
  trial: 'primary',
  delinquent: 'danger',
  canceled: 'warning',
  suspended: 'neutral',
}

export interface SaasMetrics {
  stores: number
  paying: number
  trialing: number
  delinquent: number
  mrrCents: number
  arrCents: number
  /** % de lojas que cancelaram/suspenderam sobre o total já pagante (simulado). */
  churnPercent: number
  delinquentCents: number
  arpuCents: number
}

export function computeMetrics(rows: StoreRow[], openOverdueCents: number): SaasMetrics {
  const paying = rows.filter((r) => r.mrrCents > 0)
  const mrrCents = rows.reduce((s, r) => s + r.mrrCents, 0)
  const lost = rows.filter((r) => r.health === 'canceled' || r.health === 'suspended').length
  const everPaid = paying.length + lost
  return {
    stores: rows.length,
    paying: paying.length,
    trialing: rows.filter((r) => r.health === 'trial').length,
    delinquent: rows.filter((r) => r.health === 'delinquent').length,
    mrrCents,
    arrCents: mrrCents * 12,
    churnPercent: everPaid ? Math.round((lost / everPaid) * 1000) / 10 : 0,
    delinquentCents: openOverdueCents,
    arpuCents: paying.length ? Math.round(mrrCents / paying.length) : 0,
  }
}

/** Lojas fictícias para a demonstração do painel (marcadas `simulated`). */
export function simulatedStores(now = Date.now()): StoreRow[] {
  const day = 86_400_000
  const mk = (
    n: number,
    name: string,
    planId: string,
    planName: string,
    mrrCents: number,
    health: StoreHealth,
    orders: number,
    ageDays: number,
  ): StoreRow => ({
    id: `sim-${n}`,
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    status: health === 'suspended' ? 'suspended' : health === 'trial' ? 'trial' : 'active',
    planId,
    planName,
    subStatus:
      health === 'trial'
        ? 'trialing'
        : health === 'delinquent'
          ? 'past_due'
          : health === 'canceled'
            ? 'canceled'
            : 'active',
    mrrCents,
    revenueCents: orders * 3150,
    ordersCount: orders,
    health,
    createdAt: new Date(now - ageDays * day).toISOString(),
    simulated: true,
  })
  return [
    mk(1, 'Smash Point', 'plan-scale', 'Scale', 24900, 'ok', 940, 200),
    mk(2, 'Dog do Zé', 'plan-pro', 'Pro', 9900, 'ok', 410, 150),
    mk(3, 'Pizza Já', 'plan-pro', 'Pro', 0, 'delinquent', 230, 120),
    mk(4, 'Açaí Tropical', 'plan-start', 'Start', 0, 'ok', 60, 90),
    mk(5, 'Sushi Express', 'plan-pro', 'Pro', 0, 'trial', 12, 6),
    mk(6, 'Burger Lab', 'plan-pro', 'Pro', 0, 'canceled', 80, 220),
    mk(7, 'Taco Loco', 'plan-pro', 'Pro', 0, 'suspended', 35, 180),
    mk(8, 'Churrasquinho 10', 'plan-scale', 'Scale', 24900, 'ok', 1210, 300),
  ]
}
