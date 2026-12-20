import { beforeEach, describe, expect, it } from 'vitest'
import type { Coupon } from '@/domain'
import { assertValidCouponDraft, evaluateCoupon, normalizeCustomerKey } from './coupon.service'
import { createMockServices, resetMockData } from './index'
import { DEMO_TENANT_ID } from './seed'

const T = DEMO_TENANT_ID
let s: ReturnType<typeof createMockServices>

const base = (over: Partial<Coupon> = {}): Coupon => ({
  id: 'c1',
  tenantId: T,
  code: 'TESTE10',
  type: 'percent',
  value: 10,
  minOrderCents: 0,
  usedCount: 0,
  active: true,
  ...over,
})
// quarta-feira, 15/01/2025 12:30 local
const at = (h = 12, m = 30, day = 15) => new Date(2025, 0, day, h, m)

beforeEach(() => {
  resetMockData()
  s = createMockServices()
})

describe('evaluateCoupon', () => {
  it('percentual, fixo (limitado ao subtotal) e frete grátis', () => {
    expect(evaluateCoupon(base(), 5000)).toMatchObject({ valid: true, discountCents: 500 })
    expect(evaluateCoupon(base({ type: 'fixed', value: 800 }), 5000).discountCents).toBe(800)
    expect(evaluateCoupon(base({ type: 'fixed', value: 800 }), 500).discountCents).toBe(500)
    const fs = evaluateCoupon(base({ type: 'free_shipping', value: 0 }), 5000, {
      deliveryType: 'delivery',
      deliveryFeeCents: 700,
    })
    expect(fs).toMatchObject({ valid: true, discountCents: 700, freeShipping: true })
  })

  it('frete grátis não vale para retirada', () => {
    const r = evaluateCoupon(base({ type: 'free_shipping', value: 0 }), 5000, {
      deliveryType: 'pickup',
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toMatch(/entrega/)
  })

  it('inexistente e inativo', () => {
    expect(evaluateCoupon(undefined, 100).reason).toMatch(/não encontrado/)
    expect(evaluateCoupon(base({ active: false }), 100).reason).toMatch(/desativado/)
  })

  it('validade: antes do início e depois do fim', () => {
    const c = base({ startsAt: at(0, 0, 20).toISOString(), expiresAt: at(23, 0, 25).toISOString() })
    expect(evaluateCoupon(c, 1000, { now: at() }).reason).toMatch(/a partir de/)
    expect(evaluateCoupon(c, 1000, { now: at(12, 0, 22) }).valid).toBe(true)
    expect(evaluateCoupon(c, 1000, { now: at(12, 0, 26) }).reason).toMatch(/expirou/)
  })

  it('dias da semana', () => {
    const c = base({ weekdays: [1, 2] }) // seg, ter; 15/01/2025 é quarta
    const r = evaluateCoupon(c, 1000, { now: at() })
    expect(r.valid).toBe(false)
    expect(r.reason).toMatch(/seg, ter/)
    expect(evaluateCoupon(c, 1000, { now: at(12, 0, 14) }).valid).toBe(true)
  })

  it('janela de horário, inclusive virando o dia', () => {
    const c = base({ startTime: '18:00', endTime: '22:00' })
    expect(evaluateCoupon(c, 1000, { now: at(12) }).reason).toMatch(/18:00 às 22:00/)
    expect(evaluateCoupon(c, 1000, { now: at(19) }).valid).toBe(true)
    expect(evaluateCoupon(c, 1000, { now: at(22, 0) }).valid).toBe(false) // fim exclusivo
    const night = base({ startTime: '22:00', endTime: '02:00' })
    expect(evaluateCoupon(night, 1000, { now: at(23) }).valid).toBe(true)
    expect(evaluateCoupon(night, 1000, { now: at(1) }).valid).toBe(true)
    expect(evaluateCoupon(night, 1000, { now: at(12) }).valid).toBe(false)
  })

  it('limite total esgotado', () => {
    expect(evaluateCoupon(base({ maxUses: 3, usedCount: 3 }), 1000).reason).toMatch(/esgotou/)
    expect(evaluateCoupon(base({ maxUses: 3, usedCount: 2 }), 1000).valid).toBe(true)
  })

  it('limite por cliente exige identificação e conta usos', () => {
    const c = base({ perCustomerLimit: 1, usedBy: { '11988887777': 1 } })
    expect(evaluateCoupon(c, 1000).reason).toMatch(/telefone ou e-mail/)
    expect(evaluateCoupon(c, 1000, { customerKey: '(11) 98888-7777' }).reason).toMatch(/já usou/)
    expect(evaluateCoupon(c, 1000, { customerKey: '11999990000' }).valid).toBe(true)
    const c2 = base({ perCustomerLimit: 2, usedBy: { 'a@b.c': 2 } })
    expect(evaluateCoupon(c2, 1000, { customerKey: 'A@B.C' }).reason).toMatch(/limite de 2/)
  })

  it('primeira compra', () => {
    const c = base({ firstOrderOnly: true })
    expect(
      evaluateCoupon(c, 1000, { customerKey: '11988887777' }, { hasPriorOrder: true }).reason,
    ).toMatch(/primeira compra/)
    expect(evaluateCoupon(c, 1000, { customerKey: '11988887777' }).valid).toBe(true)
    expect(evaluateCoupon(c, 1000).valid).toBe(false)
  })

  it('valor mínimo informa quanto falta', () => {
    const r = evaluateCoupon(base({ minOrderCents: 3000 }), 2000)
    expect(r.valid).toBe(false)
    expect(r.reason).toMatch(/R\$ 30,00.*faltam R\$ 10,00/)
  })

  it('categorias: desconto só sobre itens elegíveis', () => {
    const c = base({ categoryIds: ['cat-drinks'], value: 50 })
    const r = evaluateCoupon(c, 5000, {
      categorySubtotals: { 'cat-burgers': 4000, 'cat-drinks': 1000 },
    })
    expect(r.discountCents).toBe(500)
    const none = evaluateCoupon(c, 4000, { categorySubtotals: { 'cat-burgers': 4000 } })
    expect(none.valid).toBe(false)
    // sem subtotais por categoria, aplica no total (backend deve reaplicar)
    expect(evaluateCoupon(c, 5000).discountCents).toBe(2500)
  })

  it('normalizeCustomerKey', () => {
    expect(normalizeCustomerKey(' (11) 9 8888-7777 ')).toBe('11988887777')
    expect(normalizeCustomerKey('Ana@X.com')).toBe('ana@x.com')
    expect(normalizeCustomerKey('  ')).toBeUndefined()
  })
})

describe('assertValidCouponDraft', () => {
  const draft = (over: Partial<Coupon> = {}) => {
    const { id: _i, tenantId: _t, usedCount: _u, ...rest } = base(over)
    return rest
  }
  it('aceita cupom válido', () => expect(() => assertValidCouponDraft(draft())).not.toThrow())
  it.each([
    [{ code: '' }, /código/],
    [{ code: 'a b' }, /3 a 20/],
    [{ code: 'AB' }, /3 a 20/],
    [{ value: 0 }, /entre 1 e 100/],
    [{ value: 101 }, /entre 1 e 100/],
    [{ value: 10.5 }, /inteiro/],
    [{ type: 'fixed' as const, value: 0 }, /fixo/],
    [{ minOrderCents: -1 }, /mínimo/],
    [{ maxUses: 0 }, /limite total/],
    [{ perCustomerLimit: 0 }, /por cliente/],
    [{ maxUses: 2, perCustomerLimit: 3 }, /não pode superar/],
    [{ startsAt: '2025-02-01T00:00:00Z', expiresAt: '2025-01-01T00:00:00Z' }, /posterior/],
    [{ weekdays: [7] }, /Dia da semana/],
    [{ startTime: '10:00' }, /inicial e o final/],
    [{ startTime: '25:00', endTime: '26:00' }, /inválido/],
    [{ startTime: '10:00', endTime: '10:00' }, /iguais/],
  ])('rejeita %j', (over, msg) => {
    expect(() => assertValidCouponDraft(draft(over as Partial<Coupon>))).toThrow(msg)
  })
})

describe('CouponService (mock)', () => {
  const draft = (over: Partial<Coupon> = {}) => {
    const { id: _i, tenantId: _t, usedCount: _u, ...rest } = base(over)
    return rest
  }

  it('save cria (código em maiúsculas, usedCount 0), edita e impede duplicado', async () => {
    const c = await s.coupons.save(T, draft({ code: ' novo10 ' }))
    expect(c).toMatchObject({ code: 'NOVO10', usedCount: 0 })
    const up = await s.coupons.save(T, { ...draft({ code: 'novo10', value: 20 }), id: c.id })
    expect(up.value).toBe(20)
    await expect(s.coupons.save(T, draft({ code: 'NOVO10' }))).rejects.toMatchObject({
      code: 'CONFLICT',
    })
    await expect(s.coupons.save(T, draft({ code: 'X', value: 5 }))).rejects.toMatchObject({
      code: 'VALIDATION',
    })
  })

  it('frete grátis zera o valor ao salvar', async () => {
    const c = await s.coupons.save(T, draft({ code: 'FRETE', type: 'free_shipping', value: 99 }))
    expect(c.value).toBe(0)
  })

  it('remove', async () => {
    const c = await s.coupons.save(T, draft({ code: 'TEMP' }))
    await s.coupons.remove(T, c.id)
    expect((await s.coupons.list(T)).some((x) => x.code === 'TEMP')).toBe(false)
  })

  it('validate trata código vazio e é case-insensitive', async () => {
    expect((await s.coupons.validate(T, '  ', 5000)).reason).toMatch(/Informe/)
    expect((await s.coupons.validate(T, 'bemvindo10', 5000)).discountCents).toBe(500)
  })

  it('redeem conta usos, por cliente e respeita limites', async () => {
    await s.coupons.save(T, draft({ code: 'UMA', maxUses: 2, perCustomerLimit: 1 }))
    await s.coupons.redeem(T, 'uma', '(11) 98888-7777')
    const after = (await s.coupons.list(T)).find((c) => c.code === 'UMA')!
    expect(after.usedCount).toBe(1)
    expect(after.usedBy).toEqual({ '11988887777': 1 })
    expect(
      (await s.coupons.validate(T, 'UMA', 5000, { customerKey: '11988887777' })).reason,
    ).toMatch(/já usou/)
    await expect(s.coupons.redeem(T, 'UMA', '11988887777')).rejects.toMatchObject({
      code: 'CONFLICT',
    })
    await s.coupons.redeem(T, 'UMA', '11977776666')
    await expect(s.coupons.redeem(T, 'UMA', '11955554444')).rejects.toThrow(/esgotou/)
    await expect(s.coupons.redeem(T, 'NAOEXISTE')).rejects.toMatchObject({ status: 404 })
  })

  it('primeira compra consulta pedidos existentes (seed tem cliente 11988887777)', async () => {
    await s.coupons.save(T, draft({ code: 'PRIMEIRA', firstOrderOnly: true }))
    expect(
      (await s.coupons.validate(T, 'PRIMEIRA', 5000, { customerKey: '11988887777' })).reason,
    ).toMatch(/primeira compra/)
    expect(
      (await s.coupons.validate(T, 'PRIMEIRA', 5000, { customerKey: '11900000000' })).valid,
    ).toBe(true)
  })

  it('isola por loja', async () => {
    expect((await s.coupons.validate('outra-loja', 'BEMVINDO10', 5000)).valid).toBe(false)
  })
})
