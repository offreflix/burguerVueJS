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
    startTrial: 'POST /tenants/:tenantId/subscription/trial',
    resume: 'POST /tenants/:tenantId/subscription/resume',
    payInvoice: 'POST /tenants/:tenantId/invoices/:invoiceId/pay (checkout/boleto/pix do provedor)',
    getPaymentMethod: 'GET /tenants/:tenantId/payment-method',
    setPaymentMethod: 'PUT /tenants/:tenantId/payment-method (token do provedor, nunca o cartão)',
  })
}
