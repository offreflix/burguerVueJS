import type { Category, OptionGroup, Product } from '@/domain'
import { DEMO_TENANT_ID } from './ids'

const t = DEMO_TENANT_ID

export function seedCategories(): Category[] {
  return [
    { id: 'cat-burgers', tenantId: t, name: 'Hambúrgueres', order: 1, active: true },
    { id: 'cat-sides', tenantId: t, name: 'Acompanhamentos', order: 2, active: true },
    { id: 'cat-drinks', tenantId: t, name: 'Bebidas', order: 3, active: true },
    { id: 'cat-desserts', tenantId: t, name: 'Sobremesas', order: 4, active: true },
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

const bread: OptionGroup = {
  id: 'og-bread',
  name: 'Pão',
  min: 1,
  max: 1,
  options: [
    { id: 'op-brioche', name: 'Brioche', priceCents: 0, available: true },
    { id: 'op-sesame', name: 'Gergelim', priceCents: 0, available: true },
    { id: 'op-gluten', name: 'Sem glúten', priceCents: 500, available: true },
  ],
}

const patty: OptionGroup = {
  id: 'og-patty',
  name: 'Carne',
  min: 1,
  max: 1,
  options: [
    { id: 'op-beef', name: 'Bovina 160g', priceCents: 1800, available: true },
    { id: 'op-double', name: 'Bovina dupla 2x160g', priceCents: 2800, available: true },
    { id: 'op-chicken', name: 'Frango empanado', priceCents: 1600, available: true },
    { id: 'op-plant', name: 'Grão-de-bico', priceCents: 1700, available: true },
  ],
}

const toppings: OptionGroup = {
  id: 'og-toppings',
  name: 'Opcionais',
  min: 0,
  max: 5,
  options: [
    { id: 'op-t-cheese', name: 'Queijo prato', priceCents: 300, available: true },
    { id: 'op-t-bacon', name: 'Bacon', priceCents: 400, available: true },
    { id: 'op-t-onion', name: 'Cebola caramelizada', priceCents: 300, available: true },
    { id: 'op-t-pickle', name: 'Picles', priceCents: 200, available: true },
    { id: 'op-t-sauce', name: 'Molho especial', priceCents: 250, available: true },
  ],
}

const size: OptionGroup = {
  id: 'og-size',
  name: 'Tamanho',
  min: 1,
  max: 1,
  options: [
    { id: 'op-s-reg', name: 'Regular', priceCents: 0, available: true },
    { id: 'op-s-large', name: 'Grande', priceCents: 600, available: true },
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
  const flag = (p: Product, extra: Partial<Product>): Product => ({ ...p, ...extra })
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
    flag(
      mk(
        'prod-double',
        'cat-burgers',
        'Duplo Supernova',
        'Dois blends 160g, cheddar duplo, picles e molho especial.',
        4290,
        4,
        [point, extras],
      ),
      { bestSeller: true },
    ),
    mk(
      'prod-chicken',
      'cat-burgers',
      'Frango Crocante',
      'Filé de frango empanado, queijo prato, alface e maionese.',
      3090,
      5,
      [extras],
    ),
    flag(
      mk(
        'prod-builder',
        'cat-burgers',
        'Monte seu Burger',
        'Escolha o pão, a carne e os opcionais do seu jeito.',
        1000,
        6,
        [bread, patty, toppings],
      ),
      { builder: true, featured: true },
    ),
    mk(
      'prod-cheesefries',
      'cat-sides',
      'Batata Cheddar e Bacon',
      'Batata frita coberta com cheddar cremoso e bacon.',
      2290,
      3,
      [size],
    ),
    mk('prod-juice', 'cat-drinks', 'Suco Natural', 'Laranja ou limão (400ml).', 1090, 3),
    mk(
      'prod-brownie',
      'cat-desserts',
      'Brownie com Sorvete',
      'Brownie quente e bola de baunilha.',
      1890,
      1,
    ),
    mk(
      'prod-pudding',
      'cat-desserts',
      'Pudim da Casa',
      'Fatia individual com calda de caramelo.',
      1290,
      2,
    ),
  ]
}
