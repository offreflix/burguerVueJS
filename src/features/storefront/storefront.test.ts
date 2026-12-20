import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'
import type { Product } from '@/domain'
import { resetMockData } from '@/services/mock'
import { getOpenStatus } from './lib/hours'
import { buildOptions, initialSelection, validateSelection } from './lib/options'
import { plain, validateAddress, validateCustomer } from './lib/checkout'
import { useStorefrontCartStore } from './stores/cart'

const hours = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday: weekday as 0 | 1 | 2 | 3 | 4 | 5 | 6,
  open: '18:00',
  close: '23:00',
  closed: weekday === 1,
}))
const base = { hours, status: 'active' as const }
// 2026-06-03 é quarta-feira.
const at = (h: number, m = 0, day = 3) => new Date(2026, 5, day, h, m)

describe('getOpenStatus', () => {
  it('aberto dentro do horário', () => {
    expect(getOpenStatus(base, at(19)).open).toBe(true)
  })
  it('fechado antes de abrir informa horário', () => {
    const s = getOpenStatus(base, at(10))
    expect(s.open).toBe(false)
    expect(s.label).toContain('18:00')
  })
  it('dia fechado aponta próxima abertura', () => {
    const s = getOpenStatus(base, at(19, 0, 1)) // segunda
    expect(s.open).toBe(false)
    expect(s.label).toContain('amanhã')
  })
  it('pausada ou suspensa bloqueia', () => {
    expect(getOpenStatus({ ...base, paused: true }, at(19)).open).toBe(false)
    expect(getOpenStatus({ ...base, status: 'suspended' }, at(19)).open).toBe(false)
  })
  it('turno que vira a madrugada', () => {
    const night = hours.map((h) => ({ ...h, close: '02:00', closed: false }))
    expect(getOpenStatus({ ...base, hours: night }, at(1)).open).toBe(true)
  })
})

const product: Product = {
  id: 'p1',
  tenantId: 't',
  categoryId: 'c',
  name: 'X',
  description: '',
  priceCents: 1000,
  available: true,
  order: 1,
  optionGroups: [
    {
      id: 'g1',
      name: 'Ponto',
      min: 1,
      max: 1,
      options: [{ id: 'o1', name: 'Ao ponto', priceCents: 0, available: true }],
    },
    {
      id: 'g2',
      name: 'Extras',
      min: 0,
      max: 2,
      options: [
        { id: 'o2', name: 'Bacon', priceCents: 400, available: true },
        { id: 'o3', name: 'Ovo', priceCents: 200, available: true },
        { id: 'o4', name: 'Off', priceCents: 100, available: false },
      ],
    },
  ],
}

describe('opções do produto', () => {
  it('pré-seleciona obrigatório e valida limites', () => {
    const sel = initialSelection(product)
    expect(sel.g1).toEqual(['o1'])
    expect(validateSelection(product, sel)).toEqual({})
    expect(validateSelection(product, { ...sel, g1: [] }).g1).toBeTruthy()
    expect(validateSelection(product, { ...sel, g2: ['o2', 'o3', 'o4'] }).g2).toBeTruthy()
  })
  it('ignora opção indisponível ao montar', () => {
    const opts = buildOptions(product, { g1: ['o1'], g2: ['o2', 'o4'] })
    expect(opts.map((o) => o.optionId)).toEqual(['o1', 'o2'])
  })
})

describe('validações do checkout', () => {
  it('cliente e endereço', () => {
    expect(Object.keys(validateCustomer({ name: '', phone: '123' }))).toEqual(['name', 'phone'])
    expect(validateCustomer({ name: 'Ana', phone: '(11) 98888-7777' })).toEqual({})
    expect(Object.keys(validateAddress({})).length).toBeGreaterThan(3)
  })
})

describe('carrinho', () => {
  beforeEach(() => {
    resetMockData()
    localStorage.clear()
    setActivePinia(createPinia())
  })
  const line = {
    productId: 'p1',
    name: 'X',
    unitPriceCents: 1000,
    quantity: 1,
    options: [{ groupId: 'g2', optionId: 'o2', name: 'Bacon', priceCents: 400 }],
  }

  it('soma, mescla linhas iguais e remove com qtd 0', () => {
    const cart = useStorefrontCartStore()
    cart.load('t1')
    cart.add(line)
    cart.add(line)
    expect(cart.items).toHaveLength(1)
    expect(cart.count).toBe(2)
    expect(cart.subtotalCents).toBe(2800)
    cart.add({ ...line, notes: 'sem sal' })
    expect(cart.items).toHaveLength(2)
    cart.setQuantity(cart.items[0]!.id, 0)
    expect(cart.items).toHaveLength(1)
  })

  it('persiste por loja', async () => {
    const cart = useStorefrontCartStore()
    cart.load('t1')
    cart.add(line)
    await Promise.resolve()
    expect(localStorage.getItem('burguer:v1:storefront:cart:t1')).toContain('"p1"')
    cart.load('t2')
    expect(cart.items).toHaveLength(0)
    cart.load('t1')
    expect(cart.items).toHaveLength(1)
  })

  it('ignora storage corrompido', () => {
    localStorage.setItem('burguer:v1:storefront:cart:t9', '{oops')
    const cart = useStorefrontCartStore()
    cart.load('t9')
    expect(cart.items).toEqual([])
  })
})

describe('plain', () => {
  it('remove proxies reativos para que structuredClone funcione', () => {
    const r = reactive({ options: [{ name: 'Bacon', priceCents: 300 }] })
    expect(() => structuredClone(r.options)).toThrow()
    expect(structuredClone(plain(r.options))).toEqual([{ name: 'Bacon', priceCents: 300 }])
    expect(plain(undefined)).toBeUndefined()
  })
})
