import type { BillingService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createBillingHttp(_client?: HttpClient): BillingService {
  return notImplementedService<BillingService>({
    listPlans: 'GET /plans',
    savePlan: 'POST|PUT /platform/plans[/:id] (superadmin)',
    getSubscription: 'GET /tenants/:tenantId/subscription',
    listSubscriptions: 'GET /platform/subscriptions (superadmin)',
    changePlan: 'PUT /tenants/:tenantId/subscription (checkout do provedor)',
    cancel: 'POST /tenants/:tenantId/subscription/cancel',
    listInvoices: 'GET /tenants/:tenantId/invoices',
  })
}
