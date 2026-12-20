import type { Category, OptionGroup, Product } from '@/domain'
import { uuid } from '@/utils/uuid'

export type ProductDraft = Omit<Product, 'id' | 'tenantId'> & { id?: string }
/** Clone profundo seguro para proxies reativos do Vue. */
export const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

export type Errors = Record<string, string>

export function emptyProduct(categoryId = '', order = 1): ProductDraft {
  return {
    categoryId,
    name: '',
    description: '',
    priceCents: 0,
    optionGroups: [],
    available: true,
    order,
    featured: false,
    bestSeller: false,
    builder: false,
  }
}

export function newOption(name = '', priceCents = 0) {
  return { id: uuid(), name, priceCents, available: true }
}

export function newGroup(name = ''): OptionGroup {
  return { id: uuid(), name, min: 0, max: 1, options: [newOption()] }
}

/** Grupos padrão do montador de burger (pão/carne/opcionais). */
export function builderGroups(): OptionGroup[] {
  const o = newOption
  return [
    {
      id: uuid(),
      name: 'Pão',
      min: 1,
      max: 1,
      options: [o('Brioche'), o('Gergelim'), o('Sem glúten', 500)],
    },
    {
      id: uuid(),
      name: 'Carne',
      min: 1,
      max: 1,
      options: [
        o('Bovina 160g', 1800),
        o('Bovina dupla 2x160g', 2800),
        o('Frango empanado', 1600),
        o('Grão-de-bico', 1700),
      ],
    },
    {
      id: uuid(),
      name: 'Opcionais',
      min: 0,
      max: 5,
      options: [
        o('Queijo prato', 300),
        o('Bacon', 400),
        o('Cebola caramelizada', 300),
        o('Picles', 200),
      ],
    },
  ]
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/

export function validateCategory(c: {
  name: string
  hours?: { from: string; to: string }
}): Errors {
  const e: Errors = {}
  if (!c.name.trim()) e.name = 'Informe o nome da categoria.'
  if (c.hours) {
    if (!HHMM.test(c.hours.from) || !HHMM.test(c.hours.to)) e.hours = 'Horário inválido (HH:MM).'
    else if (c.hours.from === c.hours.to) e.hours = 'Início e fim não podem ser iguais.'
  }
  return e
}

export function validateProduct(p: ProductDraft): Errors {
  const e: Errors = {}
  if (!p.name.trim()) e.name = 'Informe o nome do produto.'
  if (!p.categoryId) e.categoryId = 'Escolha uma categoria.'
  if (!Number.isInteger(p.priceCents) || p.priceCents < 0) e.priceCents = 'Preço inválido.'
  p.optionGroups.forEach((g, i) => {
    if (!g.name.trim()) e[`group.${i}.name`] = 'Informe o nome do grupo.'
    if (g.min < 0) e[`group.${i}.min`] = 'Mínimo não pode ser negativo.'
    else if (g.max < 1) e[`group.${i}.max`] = 'Máximo deve ser pelo menos 1.'
    else if (g.min > g.max) e[`group.${i}.min`] = 'Mínimo não pode exceder o máximo.'
    if (g.options.length === 0) e[`group.${i}.options`] = 'Adicione ao menos uma opção.'
    else if (g.min > g.options.filter((o) => o.available).length)
      e[`group.${i}.min`] = 'Mínimo maior que o número de opções disponíveis.'
    g.options.forEach((o, j) => {
      if (!o.name.trim()) e[`group.${i}.option.${j}.name`] = 'Informe o nome.'
      if (!Number.isInteger(o.priceCents) || o.priceCents < 0)
        e[`group.${i}.option.${j}.price`] = 'Preço inválido.'
    })
  })
  return e
}

/** Máscara BRL: dígitos digitados viram centavos (`"1990"` -> 1990). */
export function digitsToCents(input: string): number {
  const digits = input.replace(/\D/g, '').slice(0, 9)
  return digits ? Number(digits) : 0
}

/** Move o item `id` uma posição (-1 sobe, +1 desce) e renumera `order` (1..n). */
export function reorder<T extends { id: string; order: number }>(
  list: T[],
  id: string,
  delta: -1 | 1,
): T[] {
  const sorted = [...list].sort((a, b) => a.order - b.order)
  const i = sorted.findIndex((x) => x.id === id)
  const j = i + delta
  if (i < 0 || j < 0 || j >= sorted.length) return sorted.map((x, k) => ({ ...x, order: k + 1 }))
  const [item] = sorted.splice(i, 1)
  sorted.splice(j, 0, item!)
  return sorted.map((x, k) => ({ ...x, order: k + 1 }))
}

/** Cópia do produto com ids novos (grupos/opções), "(cópia)" no nome e indisponível. */
export function duplicateProduct(p: Product, order: number): ProductDraft {
  const { id: _id, tenantId: _t, ...rest } = clone(p)
  return {
    ...rest,
    name: `${p.name} (cópia)`,
    available: false,
    order,
    optionGroups: rest.optionGroups.map((g) => ({
      ...g,
      id: uuid(),
      options: g.options.map((o) => ({ ...o, id: uuid() })),
    })),
  }
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export interface AdminFilter {
  search: string
  categoryId: string
  availability: 'all' | 'available' | 'unavailable'
}

export function filterProducts(products: Product[], f: AdminFilter): Product[] {
  const q = norm(f.search.trim())
  return products.filter(
    (p) =>
      (!f.categoryId || p.categoryId === f.categoryId) &&
      (f.availability === 'all' || (f.availability === 'available') === p.available) &&
      (!q || norm(p.name).includes(q) || norm(p.description).includes(q)),
  )
}

/** A categoria está vendendo agora? (suporta janela que cruza a meia-noite) */
export function categoryOpenAt(c: Pick<Category, 'active' | 'hours'>, now: Date): boolean {
  if (!c.active) return false
  if (!c.hours) return true
  const cur = now.getHours() * 60 + now.getMinutes()
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5))
  const from = toMin(c.hours.from)
  const to = toMin(c.hours.to)
  return from < to ? cur >= from && cur < to : cur >= from || cur < to
}

/** Menor preço de venda considerando grupos obrigatórios (mínimo de cada um). */
export function priceFrom(p: Pick<Product, 'priceCents' | 'optionGroups'>): number {
  return (
    p.priceCents +
    p.optionGroups.reduce((sum, g) => {
      if (g.min <= 0) return sum
      const prices = g.options
        .filter((o) => o.available)
        .map((o) => o.priceCents)
        .sort((a, b) => a - b)
      return sum + prices.slice(0, g.min).reduce((a, b) => a + b, 0)
    }, 0)
  )
}
