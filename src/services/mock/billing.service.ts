import type { BillingInterval, Plan, Subscription } from '@/domain'
import { ApiError } from '@/utils/errors'
import type { BillingService } from '../contracts'
import { scopeToTenant } from './collection'
import { billingPaymentMethodsCol, invoicesCol, plansCol, subscriptionsCol, tenantsCol } from './db'

const DAY = 86_400_000
const TRIAL_DAYS = 14

/** Preço total do ciclo (mensal, ou anual com desconto de 20% quando o plano não define). */
function cyclePrice(plan: Plan, interval: BillingInterval): number {
  if (interval === 'month') return plan.priceCents
  return plan.yearlyPriceCents ?? Math.round(plan.priceCents * 12 * 0.8)
}

// Backend real: Stripe/Asaas/Pagar.me — assinaturas + webhooks (veja src/features/billing-platform/README.md).
// SEM pagamento real: faturas são "pagas" por `payInvoice` (simulado).
export function createBillingMock(): BillingService {
  const subs = (t: string) => scopeToTenant(subscriptionsCol(), t)
  const invoices = (t: string) => scopeToTenant(invoicesCol(), t)

  async function requirePlan(planId: string) {
    const plan = await plansCol().get(planId)
    if (!plan) throw new ApiError('Plano não encontrado.', 404, 'NOT_FOUND')
    return plan
  }
  async function requireSub(tenantId: string) {
    const current = (await subs(tenantId).list())[0]
    if (!current) throw new ApiError('Assinatura não encontrada.', 404, 'NOT_FOUND')
    return current
  }
  async function issueInvoice(sub: Subscription, plan: Plan, interval: BillingInterval) {
    const amountCents = cyclePrice(plan, interval)
    if (amountCents <= 0) return
    const all = await invoicesCol().list()
    const now = Date.now()
    await invoices(sub.tenantId).insert({
      subscriptionId: sub.id,
      amountCents,
      status: 'open',
      number: `${new Date(now).getFullYear()}-${String(all.length + 1).padStart(4, '0')}`,
      description: `Plano ${plan.name} — ${interval === 'year' ? 'anual' : 'mensal'}`,
      issuedAt: new Date(now).toISOString(),
      dueAt: new Date(now + 7 * DAY).toISOString(),
    })
  }

  return {
    async listPlans() {
      return (await plansCol().list()).sort((a, b) => a.priceCents - b.priceCents)
    },

    async savePlan(plan) {
      if (plan.id && (await plansCol().get(plan.id))) return plansCol().update(plan.id, plan)
      return plansCol().insert(plan)
    },

    async getSubscription(tenantId) {
      return (await subs(tenantId).list())[0] ?? null
    },

    listSubscriptions: () => subscriptionsCol().list(),

    async changePlan(tenantId, planId, interval = 'month') {
      const plan = await requirePlan(planId)
      await tenantsCol().update(tenantId, { planId })
      const current = (await subs(tenantId).list())[0]
      const periodEnd = new Date(Date.now() + (interval === 'year' ? 365 : 30) * DAY).toISOString()
      const patch = {
        planId,
        interval,
        status: 'active' as const,
        cancelAtPeriodEnd: false,
        canceledAt: undefined,
        trialEndsAt: undefined,
        currentPeriodEnd: periodEnd,
      }
      const sub = current
        ? await subs(tenantId).update(current.id, patch)
        : await subs(tenantId).insert({ tenantId, ...patch })
      await issueInvoice(sub, plan, interval)
      return sub
    },

    async cancel(tenantId) {
      const current = await requireSub(tenantId)
      return subs(tenantId).update(current.id, {
        cancelAtPeriodEnd: true,
        canceledAt: new Date().toISOString(),
      })
    },

    async resume(tenantId) {
      const current = await requireSub(tenantId)
      return subs(tenantId).update(current.id, {
        cancelAtPeriodEnd: false,
        canceledAt: undefined,
        status: current.status === 'canceled' ? 'active' : current.status,
      })
    },

    async startTrial(tenantId, planId, days = TRIAL_DAYS) {
      await requirePlan(planId)
      const current = (await subs(tenantId).list())[0]
      if (current?.trialEndsAt)
        throw new ApiError('O período de teste já foi utilizado.', 409, 'CONFLICT')
      const trialEndsAt = new Date(Date.now() + days * DAY).toISOString()
      await tenantsCol().update(tenantId, { planId })
      const patch = {
        planId,
        status: 'trialing' as const,
        trialEndsAt,
        currentPeriodEnd: trialEndsAt,
        cancelAtPeriodEnd: false,
      }
      return current
        ? subs(tenantId).update(current.id, patch)
        : subs(tenantId).insert({ tenantId, interval: 'month', ...patch })
    },

    async listInvoices(tenantId) {
      return (await invoices(tenantId).list()).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
    },

    async payInvoice(tenantId, invoiceId) {
      const inv = await invoices(tenantId).get(invoiceId)
      if (!inv) throw new ApiError('Fatura não encontrada.', 404, 'NOT_FOUND')
      if (inv.status === 'paid') return inv
      if (inv.status === 'void') throw new ApiError('Fatura cancelada.', 409, 'CONFLICT')
      const paid = await invoices(tenantId).update(inv.id, {
        status: 'paid',
        paidAt: new Date().toISOString(),
      })
      const sub = (await subs(tenantId).list())[0]
      if (sub?.status === 'past_due') {
        const stillOpen = (await invoices(tenantId).list()).some((i) => i.status === 'open')
        if (!stillOpen) await subs(tenantId).update(sub.id, { status: 'active' })
      }
      return paid
    },

    async getPaymentMethod(tenantId) {
      return (await scopeToTenant(billingPaymentMethodsCol(), tenantId).list())[0] ?? null
    },

    async setPaymentMethod(tenantId, input) {
      if (!/^\d{4}$/.test(input.last4))
        throw new ApiError('Informe apenas os 4 últimos dígitos.', 400, 'VALIDATION')
      const col = scopeToTenant(billingPaymentMethodsCol(), tenantId)
      const current = (await col.list())[0]
      return current ? col.update(current.id, input) : col.insert(input)
    },
  }
}
