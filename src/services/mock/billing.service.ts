import { ApiError } from '@/utils/errors'
import type { BillingService } from '../contracts'
import { scopeToTenant } from './collection'
import { invoicesCol, plansCol, subscriptionsCol, tenantsCol } from './db'

// TODO(agent-9): billing-platform — trial, upgrade/downgrade proporcional, inadimplência, faturas.
// Backend real: Stripe/Asaas/Pagar.me assinaturas + webhooks. SEM pagamento real nesta fase.
export function createBillingMock(): BillingService {
  const subs = (t: string) => scopeToTenant(subscriptionsCol(), t)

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

    async changePlan(tenantId, planId) {
      if (!(await plansCol().get(planId)))
        throw new ApiError('Plano não encontrado.', 404, 'NOT_FOUND')
      await tenantsCol().update(tenantId, { planId })
      const current = (await subs(tenantId).list())[0]
      if (current)
        return subs(tenantId).update(current.id, {
          planId,
          status: 'active',
          cancelAtPeriodEnd: false,
        })
      return subs(tenantId).insert({
        tenantId,
        planId,
        status: 'active',
        currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      })
    },

    async cancel(tenantId) {
      const current = (await subs(tenantId).list())[0]
      if (!current) throw new ApiError('Assinatura não encontrada.', 404, 'NOT_FOUND')
      return subs(tenantId).update(current.id, { cancelAtPeriodEnd: true })
    },

    async listInvoices(tenantId) {
      return (await scopeToTenant(invoicesCol(), tenantId).list()).sort((a, b) =>
        b.issuedAt.localeCompare(a.issuedAt),
      )
    },
  }
}
