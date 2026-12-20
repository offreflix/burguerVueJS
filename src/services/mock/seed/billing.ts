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
      description: 'Para começar a vender hoje, sem custo.',
      features: ['Cardápio digital', 'Até 30 produtos', '100 pedidos/mês', '1 usuário'],
      limits: { products: 30, ordersPerMonth: 100, staff: 1 },
    },
    {
      id: PLAN_PRO,
      name: 'Pro',
      priceCents: 9900,
      interval: 'month',
      active: true,
      description: 'Para lojas em crescimento.',
      highlighted: true,
      yearlyPriceCents: 95_040,
      features: [
        'Produtos ilimitados',
        '1.000 pedidos/mês',
        'Até 5 usuários',
        'Pix e cartão',
        'Cupons e relatórios',
      ],
      limits: { products: null, ordersPerMonth: 1000, staff: 5 },
    },
    {
      id: PLAN_SCALE,
      name: 'Scale',
      priceCents: 24900,
      interval: 'month',
      active: true,
      description: 'Para operações com alto volume.',
      yearlyPriceCents: 239_040,
      features: [
        'Tudo do Pro',
        'Pedidos ilimitados',
        'Usuários ilimitados',
        'Domínio próprio',
        'Suporte prioritário',
      ],
      limits: { products: null, ordersPerMonth: null, staff: null },
    },
  ]
}

const DAY = 86_400_000
const at = (days: number) => new Date(Date.now() + days * DAY).toISOString()

export function seedSubscriptions(): Subscription[] {
  return [
    {
      id: 'sub-demo',
      tenantId: DEMO_TENANT_ID,
      planId: PLAN_PRO,
      status: 'active',
      interval: 'month',
      currentPeriodEnd: at(12),
    },
  ]
}

export function seedInvoices(): Invoice[] {
  const inv = (n: number, daysAgo: number, paid: boolean): Invoice => ({
    id: `inv-${n}`,
    number: `2026-${String(n).padStart(4, '0')}`,
    tenantId: DEMO_TENANT_ID,
    subscriptionId: 'sub-demo',
    amountCents: 9900,
    description: 'Plano Pro — mensal',
    status: paid ? 'paid' : 'open',
    issuedAt: at(-daysAgo),
    dueAt: at(-daysAgo + 7),
    ...(paid ? { paidAt: at(-daysAgo + 1) } : {}),
  })
  return [inv(1, 78, true), inv(2, 48, true), inv(3, 18, true), inv(4, 1, false)]
}
