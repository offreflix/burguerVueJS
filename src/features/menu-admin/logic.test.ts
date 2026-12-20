import { describe, expect, it } from 'vitest'
import type { Product } from '@/domain'
import {
  builderGroups,
  categoryOpenAt,
  digitsToCents,
  duplicateProduct,
  emptyProduct,
  filterProducts,
  newGroup,
  priceFrom,
  reorder,
  validateCategory,
  validateProduct,
} from './logic'
import { fitSize } from './imageResize'

const prod = (over: Partial<Product> = {}): Product => ({
  id: 'p1',
  tenantId: 't',
  categoryId: 'c1',
  name: 'Burger',
  description: 'Bacon crocante',
  priceCents: 2000,
  optionGroups: [],
  available: true,
  order: 1,
  ...over,
})

describe('validação', () => {
  it('exige nome, categoria e preço válido', () => {
    const e = validateProduct({ ...emptyProduct(), priceCents: -1 })
    expect(Object.keys(e)).toEqual(expect.arrayContaining(['name', 'categoryId', 'priceCents']))
    expect(validateProduct({ ...emptyProduct('c'), name: 'X' })).toEqual({})
  })
  it('valida min/max dos grupos', () => {
    const g = { ...newGroup('Pontos'), min: 3, max: 2 }
    const e = validateProduct({ ...emptyProduct('c'), name: 'X', optionGroups: [g] })
    expect(e['group.0.min']).toBeTruthy()
  })
  it('categoria: nome e horário', () => {
    expect(validateCategory({ name: ' ' }).name).toBeTruthy()
    expect(
      validateCategory({ name: 'A', hours: { from: '25:00', to: '10:00' } }).hours,
    ).toBeTruthy()
    expect(validateCategory({ name: 'A', hours: { from: '18:00', to: '23:00' } })).toEqual({})
  })
})

describe('máscara e preço', () => {
  it('converte dígitos em centavos', () => {
    expect(digitsToCents('R$ 19,90')).toBe(1990)
    expect(digitsToCents('')).toBe(0)
  })
  it('priceFrom soma o mínimo dos grupos obrigatórios', () => {
    const [bread, patty] = builderGroups()
    expect(priceFrom({ priceCents: 1000, optionGroups: [bread!, patty!] })).toBe(1000 + 0 + 1600)
  })
})

describe('ordenação, duplicação e filtro', () => {
  it('reorder troca posições e renumera', () => {
    const l = [
      prod({ id: 'a', order: 1 }),
      prod({ id: 'b', order: 2 }),
      prod({ id: 'c', order: 3 }),
    ]
    expect(reorder(l, 'c', -1).map((x) => x.id)).toEqual(['a', 'c', 'b'])
    expect(reorder(l, 'a', -1).map((x) => x.order)).toEqual([1, 2, 3])
  })
  it('duplicate gera ids novos e indisponível', () => {
    const p = prod({ optionGroups: builderGroups() })
    const d = duplicateProduct(p, 5)
    expect(d.id).toBeUndefined()
    expect(d.name).toBe('Burger (cópia)')
    expect(d.available).toBe(false)
    expect(d.optionGroups[0]!.id).not.toBe(p.optionGroups[0]!.id)
  })
  it('filtra por busca sem acento, categoria e disponibilidade', () => {
    const l = [
      prod(),
      prod({ id: 'p2', name: 'Pão', description: '', categoryId: 'c2', available: false }),
    ]
    expect(
      filterProducts(l, { search: 'BACON', categoryId: '', availability: 'all' }),
    ).toHaveLength(1)
    expect(filterProducts(l, { search: '', categoryId: 'c2', availability: 'all' })).toHaveLength(1)
    expect(
      filterProducts(l, { search: '', categoryId: '', availability: 'unavailable' })[0]!.id,
    ).toBe('p2')
  })
})

describe('horários', () => {
  it('janela normal e que cruza a meia-noite', () => {
    const at = (h: number, m = 0) => new Date(2026, 0, 1, h, m)
    const c = { active: true, hours: { from: '18:00', to: '23:00' } }
    expect(categoryOpenAt(c, at(19))).toBe(true)
    expect(categoryOpenAt(c, at(23))).toBe(false)
    const night = { active: true, hours: { from: '22:00', to: '02:00' } }
    expect(categoryOpenAt(night, at(1))).toBe(true)
    expect(categoryOpenAt(night, at(12))).toBe(false)
    expect(categoryOpenAt({ active: false }, at(12))).toBe(false)
  })
})

describe('imagem', () => {
  it('fitSize mantém proporção e não amplia', () => {
    expect(fitSize(1600, 800, 800)).toEqual({ width: 800, height: 400 })
    expect(fitSize(400, 300, 800)).toEqual({ width: 400, height: 300 })
  })
})
