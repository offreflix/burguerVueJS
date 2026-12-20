import type { Invoice, Plan, Subscription } from '@/domain'
import { DEMO_TENANT_ID, PLAN_FREE, PLAN_PRO, PLAN_SCALE } from './ids'

export function seedPlans(): Plan[] {
  return [
    {
      id: PLAN_FREE,
      name: 'Start',
      priceCents: 0,
      interval: 'month',
      active: true,
      features: ['Cardápio digital', 'Até 30 produtos', '100 pedidos/mês'],
      limits: { products: 30, ordersPerMonth: 100, staff: 1 },
    },
    {
      id: PLAN_PRO,
      name: 'Pro',
      priceCents: 9900,
      interval: 'month',
      active: true,
      features: ['Produtos ilimitados', 'Pix e cartão', 'Cupons e relatórios'],
      limits: { products: null, ordersPerMonth: 1000, staff: 5 },
    },
    {
      id: PLAN_SCALE,
      name: 'Scale',
      priceCents: 24900,
      interval: 'month',
      active: true,
      features: ['Tudo do Pro', 'Multi-usuário ilimitado', 'Suporte prioritário'],
      limits: { products: null, ordersPerMonth: null, staff: null },
    },
  ]
}

export function seedSubscriptions(): Subscription[] {
  return [
    {
      id: 'sub-demo',
      tenantId: DEMO_TENANT_ID,
      planId: PLAN_PRO,
      status: 'active',
      currentPeriodEnd: '2026-02-01T00:00:00.000Z',
    },
  ]
}

export function seedInvoices(): Invoice[] {
  return [
    {
      id: 'inv-1',
      tenantId: DEMO_TENANT_ID,
      subscriptionId: 'sub-demo',
      amountCents: 9900,
      status: 'paid',
      issuedAt: '2026-01-01T00:00:00.000Z',
      dueAt: '2026-01-08T00:00:00.000Z',
      paidAt: '2026-01-02T10:00:00.000Z',
    },
  ]
}
