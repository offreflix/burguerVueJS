import { ingredients, status, seedBurgers } from '@/data/seed'
import { isBurger, DEFAULT_STATUS } from '@/types'
import type { Burger, Ingredients, NewBurger, Status, StatusOption } from '@/types'
import { ApiError } from '@/utils/errors'
import { generateId } from '@/utils/id'

// Sem backend: os pedidos ficam salvos no localStorage do navegador.
export const STORAGE_KEY = 'burguer:burgers:v1'
const LEGACY_KEY = 'burguer:burgers'
const BACKUP_KEY = 'burguer:burgers:backup'
const SEEDED_KEY = 'burguer:seeded'
const LATENCY_MS = import.meta.env.DEV ? 80 : 0

export { ApiError }

/** Catálogo estático e síncrono. */
export const catalog: { ingredients: Readonly<Ingredients>; status: readonly StatusOption[] } = {
  ingredients,
  status,
}

function parseBurgers(raw: string): Burger[] | null {
  try {
    const data: unknown = JSON.parse(raw)
    if (Array.isArray(data) && data.every(isBurger)) return data
  } catch {
    // JSON inválido
  }
  return null
}

function migrateLegacy(raw: string): Burger[] | null {
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return null
    const out: Burger[] = []
    for (const item of data as Record<string, unknown>[]) {
      const number = Number(item?.id)
      if (!item || typeof item.name !== 'string' || !Number.isFinite(number)) return null
      const migrated = {
        ...item,
        id: generateId(),
        number,
        status: typeof item.status === 'string' ? item.status : DEFAULT_STATUS,
      }
      if (!isBurger(migrated)) return null
      out.push(migrated)
    }
    return out
  } catch {
    return null
  }
}

function trySetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // sem espaço/permissão: ignora
  }
}

function save(burgers: Burger[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(burgers))
  } catch {
    throw new ApiError('Não foi possível salvar os dados no navegador.', 500, 'STORAGE')
  }
}

function seed(): Burger[] {
  const data = structuredClone(seedBurgers)
  trySetItem(SEEDED_KEY, '1')
  trySetItem(STORAGE_KEY, JSON.stringify(data))
  return data
}

function load(): Burger[] {
  let raw: string | null
  let legacy: string | null = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) legacy = localStorage.getItem(LEGACY_KEY)
  } catch {
    return structuredClone(seedBurgers)
  }

  if (raw !== null) {
    const parsed = parseBurgers(raw)
    if (parsed) return parsed
    trySetItem(BACKUP_KEY, raw)
    return seed()
  }

  if (legacy !== null) {
    const migrated = migrateLegacy(legacy)
    if (migrated) {
      trySetItem(SEEDED_KEY, '1')
      trySetItem(STORAGE_KEY, JSON.stringify(migrated))
      return migrated
    }
    trySetItem(BACKUP_KEY, legacy)
    return seed()
  }

  let seeded = false
  try {
    seeded = localStorage.getItem(SEEDED_KEY) !== null
  } catch {
    // ignora
  }
  return seeded ? [] : seed()
}

const delay = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), LATENCY_MS))

const notFound = (id: string) => new ApiError(`Pedido ${id} não encontrado.`, 404, 'NOT_FOUND')

export const api = {
  getIngredients: (): Promise<Ingredients> => delay(catalog.ingredients as Ingredients),
  getStatus: (): Promise<StatusOption[]> => delay(catalog.status as StatusOption[]),
  getBurgers: (): Promise<Burger[]> => delay(load()),

  async createBurger(burger: NewBurger & { status: Status }): Promise<Burger> {
    const burgers = load()
    const number = burgers.reduce((max, b) => Math.max(max, b.number), 0) + 1
    const created: Burger = { ...burger, id: generateId(), number }
    burgers.push(created)
    save(burgers)
    return delay(created)
  },

  /** Reinsere um pedido removido (desfazer), mantendo id e número. */
  async restoreBurger(burger: Burger): Promise<Burger> {
    const burgers = load()
    if (!burgers.some((b) => b.id === burger.id)) {
      burgers.push(burger)
      burgers.sort((a, b) => a.number - b.number)
      save(burgers)
    }
    return delay(burger)
  },

  async updateBurgerStatus(id: string, newStatus: Status): Promise<Burger> {
    const burgers = load()
    const burger = burgers.find((b) => b.id === id)
    if (!burger) throw notFound(id)
    burger.status = newStatus
    save(burgers)
    return delay(burger)
  },

  async deleteBurger(id: string): Promise<void> {
    const burgers = load()
    if (!burgers.some((b) => b.id === id)) throw notFound(id)
    save(burgers.filter((b) => b.id !== id))
    await delay(undefined)
  },
}
