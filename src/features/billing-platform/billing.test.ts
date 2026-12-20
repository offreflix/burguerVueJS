import type { Plan } from '@/domain'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetMockData } from '@/services/mock'
import { createMockServices } from '@/services/mock'
import { DEMO_TENANT_ID as T } from '@/services/mock/seed'
import { setServices, resetServices } from '@/services/container'
import { checkLimit } from './lib/limits'
import { buildOnboarding, onboardingProgress } from './lib/onboarding'
import {
  annualSavingsCents,
  buildUsage,
  cyclePriceCents,
  effectivePlan,
  monthlyEquivalentCents,
  trialDaysLeft,
} from './lib/plans'
import { computeMetrics, simulatedStores } from './lib/platform'
import { detectBrand, parseCard, parseExpiry } from './lib/card'
import { checkPlanLimit } from './usePlanLimits'

describe('preços', () => {
  const pro = {
    id: 'p',
    name: 'Pro',
    priceCents: 10_000,
    interval: 'month',
    features: [],
    active: true,
    limits: { products: null, ordersPerMonth: 10, staff: 1 },
  } as Plan
  it('anual tem 20% de desconto por padrão', () => {
    expect(cyclePriceCents(pro, 'year')).toBe(96_000)
    expect(monthlyEquivalentCents(pro, 'year')).toBe(8000)
    expect(annualSavingsCents(pro)).toBe(24_000)
  })
})

describe('limites e uso', () => {
  it('bloqueia ao atingir e libera ilimitado', () => {
    const l = { products: 2, ordersPerMonth: null, staff: 1 }
    expect(checkLimit(l, 'products', 1).allowed).toBe(true)
    expect(checkLimit(l, 'products', 2).allowed).toBe(false)
    expect(checkLimit(l, 'ordersPerMonth', 99999).allowed).toBe(true)
    const u = buildUsage(l, { products: 2, ordersPerMonth: 5, staff: 0 })
    expect(u.find((x) => x.key === 'products')?.state).toBe('full')
    expect(u.find((x) => x.key === 'ordersPerMonth')?.percent).toBe(0)
  })
  it('teste expirado cai no plano grátis', () => {
    const plans = [
      { id: 'f', priceCents: 0, active: true },
      { id: 'p', priceCents: 100, active: true },
    ] as never[]
    const sub = (d: number) =>
      ({
        planId: 'p',
        status: 'trialing',
        trialEndsAt: new Date(Date.now() + d * 864e5).toISOString(),
        currentPeriodEnd: '',
      }) as never
    expect(effectivePlan(plans, sub(3))?.id).toBe('p')
    expect(effectivePlan(plans, sub(-1))?.id).toBe('f')
    expect(trialDaysLeft(sub(3))).toBe(3)
  })
})

describe('cartão (sem guardar número)', () => {
  it('Luhn, marca e validade', () => {
    expect(parseCard('4242 4242 4242 4242')?.last4).toBe('4242')
    expect(parseCard('4242 4242 4242 4241')).toBeNull()
    expect(detectBrand('4242424242424242')).toBe('visa')
    expect(parseExpiry('01/2020')).toBeNull()
    expect(parseExpiry('12/2099')).toEqual({ month: 12, year: 2099 })
  })
})

describe('onboarding', () => {
  it('deriva progresso dos dados', () => {
    const steps = buildOnboarding({
      tenant: { name: 'X', contact: { phone: '1', address: 'a' }, hours: [{ closed: false }] },
      productCount: 1,
      zoneCount: 0,
      manual: { payment: true },
    })
    const p = onboardingProgress(steps)
    expect(p.done).toBe(4)
    expect(p.next?.id).toBe('delivery')
  })
})

describe('plataforma', () => {
  it('MRR, ARR e churn', () => {
    const m = computeMetrics(simulatedStores(), 0)
    expect(m.mrrCents).toBe(24900 * 2 + 9900)
    expect(m.arrCents).toBe(m.mrrCents * 12)
    expect(m.churnPercent).toBeGreaterThan(0)
  })
})

describe('BillingService mock', () => {
  beforeEach(() => {
    resetMockData()
    setServices(createMockServices())
  })
  afterEach(() => resetServices())
  const s = () => createMockServices().billing

  it('trial, troca de plano com fatura, pagamento e cancelamento', async () => {
    const b = s()
    const trial = await b.startTrial(T, 'plan-pro')
    expect(trial.status).toBe('trialing')
    await expect(b.startTrial(T, 'plan-pro')).rejects.toThrow()
    const sub = await b.changePlan(T, 'plan-scale', 'year')
    expect(sub.status).toBe('active')
    expect(sub.interval).toBe('year')
    const open = (await b.listInvoices(T)).filter(
      (i) => i.status === 'open' && i.amountCents === 239_040,
    )
    expect(open).toHaveLength(1)
    const paid = await b.payInvoice(T, open[0]!.id)
    expect(paid.status).toBe('paid')
    expect((await b.cancel(T)).cancelAtPeriodEnd).toBe(true)
    expect((await b.resume(T)).cancelAtPeriodEnd).toBe(false)
  })

  it('método de pagamento guarda só last4', async () => {
    const b = s()
    const pm = await b.setPaymentMethod(T, {
      brand: 'visa',
      last4: '4242',
      holder: 'A',
      expMonth: 1,
      expYear: 2099,
    })
    expect(pm.last4).toBe('4242')
    await expect(
      b.setPaymentMethod(T, {
        brand: 'visa',
        last4: '4242424242424242',
        holder: 'A',
        expMonth: 1,
        expYear: 2099,
      }),
    ).rejects.toThrow()
    expect((await b.getPaymentMethod(T))?.id).toBe(pm.id)
  })

  it('checkPlanLimit usa o consumo real', async () => {
    const c = await checkPlanLimit(T, 'staff')
    expect(c.limit).toBe(5)
    expect(c.allowed).toBe(true)
  })
})
