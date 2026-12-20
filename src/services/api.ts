import { ingredients, status, seedBurgers } from '@/data/seed'
import type { Burger, Ingredients, NewBurger, Status } from '@/types'

// Sem backend: os pedidos ficam salvos no localStorage do navegador.
const STORAGE_KEY = 'burguer:burgers'
const LATENCY_MS = 80

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function load(): Burger[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Burger[]
  } catch {
    // dados corrompidos: recomeça com os pedidos de exemplo
  }
  save(seedBurgers)
  return structuredClone(seedBurgers)
}

function save(burgers: Burger[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(burgers))
  } catch {
    throw new ApiError('Não foi possível salvar os dados no navegador.', 500)
  }
}

const delay = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), LATENCY_MS))

export const api = {
  getIngredients: (): Promise<Ingredients> => delay(ingredients),
  getStatus: (): Promise<Status[]> => delay(status),
  getBurgers: (): Promise<Burger[]> => delay(load()),

  async createBurger(burger: NewBurger & { status: string }): Promise<Burger> {
    const burgers = load()
    const id = burgers.reduce((max, b) => Math.max(max, b.id), 0) + 1
    const created: Burger = { ...burger, id }
    burgers.push(created)
    save(burgers)
    return delay(created)
  },

  async updateBurgerStatus(id: number, newStatus: string): Promise<Burger> {
    const burgers = load()
    const burger = burgers.find((b) => b.id === id)
    if (!burger) throw new ApiError(`Pedido N.º${id} não encontrado.`, 404)
    burger.status = newStatus
    save(burgers)
    return delay(burger)
  },

  async deleteBurger(id: number): Promise<Record<string, never>> {
    const burgers = load()
    if (!burgers.some((b) => b.id === id)) {
      throw new ApiError(`Pedido N.º${id} não encontrado.`, 404)
    }
    save(burgers.filter((b) => b.id !== id))
    return delay({})
  },
}
