import type { Burger, Ingredients, StatusOption } from '@/types'

// Catálogo estático (antes vinha do json-server)
export const ingredients: Readonly<Ingredients> = {
  breads: [
    {
      id: 1,
      type: 'Italiano Branco',
    },
    {
      id: 2,
      type: '3 Queijos',
    },
    {
      id: 3,
      type: 'Parmesão e Orégano',
    },
    {
      id: 4,
      type: 'Integral',
    },
    {
      id: 5,
      type: 'Pão Australiano',
    },
  ],
  meats: [
    {
      id: 1,
      type: 'Maminha',
    },
    {
      id: 2,
      type: 'Alcatra',
    },
    {
      id: 3,
      type: 'Picanha',
    },
    {
      id: 4,
      type: 'Veggie burger',
    },
  ],
  optionals: [
    {
      id: 1,
      type: 'Bacon',
    },
    {
      id: 2,
      type: 'Cheddar',
    },
    {
      id: 3,
      type: 'Salame',
    },
    {
      id: 4,
      type: 'Tomate',
    },
    {
      id: 5,
      type: 'Cebola roxa',
    },
    {
      id: 6,
      type: 'Pepino',
    },
  ],
}

export const status: readonly StatusOption[] = [
  { id: 1, type: 'Solicitado' },
  { id: 2, type: 'Em produção' },
  { id: 3, type: 'Finalizado' },
]

// Pedidos de exemplo, semeados apenas na primeira visita
export const seedBurgers: Burger[] = [
  {
    id: 'seed-1',
    number: 1,
    name: 'Cliente Exemplo',
    meat: 'Alcatra',
    bread: 'Italiano Branco',
    optionals: ['Bacon', 'Tomate'],
    status: 'Finalizado',
  },
  {
    id: 'seed-4',
    number: 4,
    name: 'Reflix',
    meat: 'Picanha',
    bread: 'Parmesão e Orégano',
    optionals: ['Bacon', 'Salame', 'Cheddar'],
    status: 'Em produção',
  },
  {
    id: 'seed-9',
    number: 9,
    name: 'Pedro',
    meat: 'Picanha',
    bread: '3 Queijos',
    optionals: ['Bacon', 'Pepino'],
    status: 'Solicitado',
  },
  {
    id: 'seed-10',
    number: 10,
    name: 'Cliente Exemplo',
    meat: 'Alcatra',
    bread: 'Pão Australiano',
    optionals: ['Bacon', 'Tomate', 'Cheddar'],
    status: 'Solicitado',
  },
]
