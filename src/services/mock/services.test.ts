import { beforeEach, describe, expect, it } from 'vitest'
import type { CreateOrderInput } from '@/domain'
import { createMockServices, resetMockData } from './index'
import { DEMO_PASSWORD, DEMO_TENANT_ID } from './seed'

const T = DEMO_TENANT_ID
let s: ReturnType<typeof createMockServices>

const orderInput = (method: 'pix' | 'cash' = 'cash'): CreateOrderInput => ({
  items: [
    {
      productId: 'prod-classic',
      name: 'Station Clássico',
      unitPriceCents: 2890,
      quantity: 2,
      options: [{ groupId: 'og-extras', optionId: 'op-bacon', name: 'Bacon', priceCents: 400 }],
    },
  ],
  customer: { name: 'Teste', phone: '11988887777' },
  delivery: { type: 'delivery', feeCents: 500 },
  payment: { method },
})

beforeEach(() => {
  resetMockData()
  s = createMockServices()
})

describe('tenants', () => {
  it('seed da loja demo e slug único', async () => {
    expect((await s.tenants.getBySlug('burguer-station'))?.name).toBe('Burguer Station')
    expect(await s.tenants.isSlugAvailable('burguer-station')).toBe(false)
    expect(await s.tenants.isSlugAvailable('Outra Loja')).toBe(true)
    await expect(s.tenants.create({ name: 'X', slug: 'burguer-station' })).rejects.toMatchObject({
      code: 'CONFLICT',
    })
  })
})

describe('auth', () => {
  it('login, sessão persistida e logout', async () => {
    expect(await s.auth.getSession()).toBeNull()
    const session = await s.auth.signIn({
      email: 'owner@burguerstation.test',
      password: DEMO_PASSWORD,
    })
    expect(session.user.role).toBe('owner')
    expect('password' in session.user).toBe(false)
    expect((await s.auth.getSession())?.token).toBe(session.token)
    await s.auth.signOut()
    expect(await s.auth.getSession()).toBeNull()
  })

  it('senha errada => 401', async () => {
    await expect(
      s.auth.signIn({ email: 'owner@burguerstation.test', password: 'x' }),
    ).rejects.toMatchObject({ status: 401 })
  })

  it('signUp de dono cria loja em trial', async () => {
    const session = await s.auth.signUp({
      name: 'Zé',
      email: 'ze@x.test',
      password: 'abc123',
      role: 'owner',
      tenantName: 'Lanches do Zé',
    })
    expect(session.user.role).toBe('owner')
    const tenant = await s.tenants.getById(session.user.tenantId!)
    expect(tenant).toMatchObject({ slug: 'lanches-do-ze', status: 'trial' })
  })

  it('onSessionChange notifica o login', async () => {
    const calls: unknown[] = []
    const off = s.auth.onSessionChange((x) => calls.push(x))
    await s.auth.signIn({ email: 'admin@burguer.test', password: DEMO_PASSWORD })
    await new Promise((r) => setTimeout(r, 20))
    off()
    expect(calls.length).toBeGreaterThan(0)
  })
})

describe('menu', () => {
  it('lista produtos disponíveis ordenados e filtra por busca', async () => {
    const all = await s.menu.listProducts(T)
    expect(all.length).toBeGreaterThan(3)
    await s.menu.setProductAvailability(T, 'prod-fries', false)
    expect(
      (await s.menu.listProducts(T, { onlyAvailable: true })).some((p) => p.id === 'prod-fries'),
    ).toBe(false)
    expect((await s.menu.listProducts(T, { search: 'BACON' }))[0]?.id).toBe('prod-bacon')
  })

  it('não apaga categoria com produtos; isola por loja', async () => {
    await expect(s.menu.deleteCategory(T, 'cat-burgers')).rejects.toMatchObject({
      code: 'CONFLICT',
    })
    expect(await s.menu.listProducts('outra-loja')).toEqual([])
  })
})

describe('orders', () => {
  it('cria com totais, número sequencial e estado inicial por forma de pagamento', async () => {
    const cash = await s.orders.create(T, orderInput('cash'))
    expect(cash.status).toBe('received')
    expect(cash.totals).toEqual({
      subtotalCents: (2890 + 400) * 2,
      deliveryFeeCents: 500,
      discountCents: 0,
      totalCents: 6580 + 500,
    })
    const pix = await s.orders.create(T, orderInput('pix'))
    expect(pix.status).toBe('pending_payment')
    expect(pix.number).toBe(cash.number + 1)
  })

  it('máquina de estados e histórico', async () => {
    const o = await s.orders.create(T, orderInput())
    await expect(s.orders.updateStatus(T, o.id, 'delivered')).rejects.toMatchObject({
      code: 'VALIDATION',
    })
    await s.orders.updateStatus(T, o.id, 'preparing', { by: 'user-staff' })
    const done = await s.orders.updateStatus(T, o.id, 'ready')
    expect(done.history.map((h) => h.status)).toEqual(['received', 'preparing', 'ready'])
    const cancelled = await s.orders.cancel(T, o.id, 'cliente desistiu')
    expect(cancelled.status).toBe('cancelled')
  })

  it('subscribe (tempo real) e escopo de loja', async () => {
    const seen: string[] = []
    const off = s.orders.subscribe(T, (e) => seen.push(e.type))
    const o = await s.orders.create(T, orderInput())
    await s.orders.updateStatus(T, o.id, 'preparing')
    off()
    expect(seen).toEqual(['created', 'updated'])
    expect(await s.orders.get('outra', o.id)).toBeNull()
  })

  it('pagamento Pix confirmado move o pedido para recebido', async () => {
    const o = await s.orders.create(T, orderInput('pix'))
    const p = await s.payments.create(T, {
      orderId: o.id,
      method: 'pix',
      amountCents: o.totals.totalCents,
    })
    expect(p.pix?.copyPaste).toBeTruthy()
    await s.payments.simulate!(T, p.id, 'paid')
    const after = await s.orders.get(T, o.id)
    expect(after).toMatchObject({ status: 'received', payment: { status: 'paid' } })
  })
})

describe('delivery e cupons', () => {
  it('CEP e cotação', async () => {
    const cep = await s.delivery.lookupCep('01310-100')
    expect(cep?.street).toBe('Avenida Paulista')
    expect(await s.delivery.lookupCep('00000000')).toBeNull()
    const ok = await s.delivery.quote(
      T,
      {
        zip: '01310100',
        street: 'x',
        number: '1',
        neighborhood: 'Bela Vista',
        city: 'SP',
        state: 'SP',
      },
      3000,
    )
    expect(ok).toMatchObject({ available: true, feeCents: 500 })
    const far = await s.delivery.quote(
      T,
      {
        zip: '99999999',
        street: 'x',
        number: '1',
        neighborhood: 'Lugar Nenhum',
        city: 'SP',
        state: 'SP',
      },
      3000,
    )
    expect(far.available).toBe(false)
  })

  it('valida e resgata cupom', async () => {
    expect(await s.coupons.validate(T, 'bemvindo10', 5000)).toMatchObject({
      valid: true,
      discountCents: 500,
    })
    expect((await s.coupons.validate(T, 'BEMVINDO10', 1000)).valid).toBe(false)
    expect((await s.coupons.validate(T, 'NAOEXISTE', 5000)).valid).toBe(false)
    await s.coupons.redeem(T, 'CINCO')
    expect((await s.coupons.list(T)).find((c) => c.code === 'CINCO')?.usedCount).toBe(1)
  })
})

describe('reports, billing, notificações, consent', () => {
  it('resumo de vendas ignora cancelados', async () => {
    const o = await s.orders.create(T, orderInput())
    await s.orders.cancel(T, o.id)
    const sum = await s.reports.summary(T, {
      from: new Date(new Date().setHours(0, 0, 0, 0)).toISOString(), // só hoje (o histórico fica de fora)
      to: '2100-01-01T00:00:00.000Z',
    })
    expect(sum.cancelledCount).toBe(1)
    expect(sum.ordersCount).toBe(4) // 4 do seed (2 entregues, 2 em andamento)
    expect(sum.topProducts[0]?.quantity).toBeGreaterThan(0)
    expect((await s.reports.platformSummary()).mrrCents).toBe(9900)
  })

  it('billing: troca de plano', async () => {
    expect((await s.billing.listPlans()).map((p) => p.name)).toEqual(['Start', 'Pro', 'Scale'])
    const sub = await s.billing.changePlan(T, 'plan-scale')
    expect(sub.planId).toBe('plan-scale')
    expect((await s.tenants.getById(T))?.planId).toBe('plan-scale')
  })

  it('notificações: push, não lidas e markAllRead', async () => {
    await s.notifications.push(T, { type: 'system', title: 'a', body: 'b' })
    expect(await s.notifications.list(T, { unreadOnly: true })).toHaveLength(1)
    await s.notifications.markAllRead(T)
    expect(await s.notifications.list(T, { unreadOnly: true })).toHaveLength(0)
  })

  it('consentimento append-only: último estado vale', async () => {
    await s.consent.set('marketing', true)
    expect(await s.consent.has('marketing')).toBe(true)
    await new Promise((r) => setTimeout(r, 2))
    await s.consent.set('marketing', false)
    expect(await s.consent.has('marketing')).toBe(false)
    expect(await s.consent.getAll()).toHaveLength(1)
  })
})
