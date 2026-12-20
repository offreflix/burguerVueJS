import type { Category, OptionGroup, Product } from '@/domain'
import { DEMO_TENANT_ID } from './ids'

const t = DEMO_TENANT_ID

export function seedCategories(): Category[] {
  return [
    { id: 'cat-burgers', tenantId: t, name: 'Hambúrgueres', order: 1, active: true },
    { id: 'cat-sides', tenantId: t, name: 'Acompanhamentos', order: 2, active: true },
    { id: 'cat-drinks', tenantId: t, name: 'Bebidas', order: 3, active: true },
  ]
}

const point: OptionGroup = {
  id: 'og-point',
  name: 'Ponto da carne',
  min: 1,
  max: 1,
  options: [
    { id: 'op-rare', name: 'Mal passado', priceCents: 0, available: true },
    { id: 'op-medium', name: 'Ao ponto', priceCents: 0, available: true },
    { id: 'op-well', name: 'Bem passado', priceCents: 0, available: true },
  ],
}

const extras: OptionGroup = {
  id: 'og-extras',
  name: 'Adicionais',
  min: 0,
  max: 3,
  options: [
    { id: 'op-bacon', name: 'Bacon', priceCents: 400, available: true },
    { id: 'op-cheddar', name: 'Cheddar', priceCents: 300, available: true },
    { id: 'op-egg', name: 'Ovo', priceCents: 200, available: true },
  ],
}

export function seedProducts(): Product[] {
  const mk = (
    id: string,
    categoryId: string,
    name: string,
    description: string,
    priceCents: number,
    order: number,
    optionGroups: OptionGroup[] = [],
  ): Product => ({
    id,
    tenantId: t,
    categoryId,
    name,
    description,
    priceCents,
    optionGroups,
    available: true,
    order,
  })
  return [
    mk(
      'prod-classic',
      'cat-burgers',
      'Station Clássico',
      'Pão brioche, blend 160g, queijo prato, alface e tomate.',
      2890,
      1,
      [point, extras],
    ),
    mk(
      'prod-bacon',
      'cat-burgers',
      'Bacon Nebulosa',
      'Blend 160g, bacon crocante, cheddar e molho da casa.',
      3490,
      2,
      [point, extras],
    ),
    mk(
      'prod-veggie',
      'cat-burgers',
      'Vegano Galáctico',
      'Burger de grão-de-bico, rúcula e maionese de ervas.',
      3290,
      3,
      [extras],
    ),
    mk('prod-fries', 'cat-sides', 'Batata Frita', 'Porção individual com sal e páprica.', 1490, 1),
    mk('prod-onion', 'cat-sides', 'Anéis de Cebola', 'Empanados e crocantes.', 1690, 2),
    mk('prod-soda', 'cat-drinks', 'Refrigerante Lata', '350ml.', 600, 1),
    mk(
      'prod-shake',
      'cat-drinks',
      'Milk Shake',
      'Chocolate, morango ou baunilha (400ml).',
      1990,
      2,
    ),
  ]
}
