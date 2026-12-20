import { ingredients, status, seedBurgers } from '@/data/seed'

// Sem backend: os pedidos ficam salvos no localStorage do navegador.
const STORAGE_KEY = 'burguer:burgers'
const LATENCY_MS = 80

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // dados corrompidos: recomeça com os pedidos de exemplo
  }
  save(seedBurgers)
  return structuredClone(seedBurgers)
}

function save(burgers) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(burgers))
  } catch {
    throw new ApiError('Não foi possível salvar os dados no navegador.', 500)
  }
}

const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), LATENCY_MS))

export const api = {
  getIngredients: () => delay(ingredients),
  getStatus: () => delay(status),
  getBurgers: () => delay(load()),

  async createBurger(burger) {
    const burgers = load()
    const id = burgers.reduce((max, b) => Math.max(max, b.id), 0) + 1
    const created = { ...burger, id }
    burgers.push(created)
    save(burgers)
    return delay(created)
  },

  async updateBurgerStatus(id, newStatus) {
    const burgers = load()
    const burger = burgers.find((b) => b.id === id)
    if (!burger) throw new ApiError(`Pedido N.º${id} não encontrado.`, 404)
    burger.status = newStatus
    save(burgers)
    return delay(burger)
  },

  async deleteBurger(id) {
    const burgers = load()
    if (!burgers.some((b) => b.id === id)) {
      throw new ApiError(`Pedido N.º${id} não encontrado.`, 404)
    }
    save(burgers.filter((b) => b.id !== id))
    return delay({})
  },
}
