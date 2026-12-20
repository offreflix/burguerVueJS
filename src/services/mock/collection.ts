/**
 * Coleção genérica sobre localStorage — base de TODOS os serviços mock.
 *
 * - Versionada: `{ version, items }` em `burguer:v1:<key>`; `migrate` opcional.
 * - Validada: `validate` por item; dado corrompido vai para `<key>:backup` e re-semeia.
 * - Seed: só quando a chave NÃO existe (esvaziar a coleção não re-semeia).
 * - Latência artificial só em DEV (nunca em produção/teste).
 * - Tempo real: `subscribe` recebe eventos created/updated/deleted. Mudanças de
 *   outras abas chegam via `storage` + BroadcastChannel (diff contra o snapshot,
 *   então receber os dois canais é idempotente).
 */
import type { Entity, TenantEntity, Unsubscribe } from '@/domain'
import { ApiError } from '@/utils/errors'
import { uuid } from '@/utils/uuid'

export const STORAGE_PREFIX = 'burguer:v1:'

let latencyOverride: number | null = null
const defaultLatency = () => (import.meta.env.DEV && import.meta.env.MODE !== 'test' ? 60 : 0)

/** Ajusta a latência simulada (ms). `null` volta ao padrão (60ms em DEV, 0 no resto). */
export function setMockLatency(ms: number | null) {
  latencyOverride = ms
}

/** Resolve com uma cópia profunda do valor após a latência simulada. */
export function delay<T>(value: T): Promise<T> {
  const ms = latencyOverride ?? defaultLatency()
  const copy = () => (value === undefined ? value : structuredClone(value))
  if (ms <= 0) return Promise.resolve(copy())
  return new Promise((resolve) => setTimeout(() => resolve(copy()), ms))
}

export type NewEntity<T extends Entity> = Omit<T, 'id'> & { id?: string }

export interface ChangeEvent<T> {
  type: 'created' | 'updated' | 'deleted'
  item: T
}

export interface CollectionOptions<T extends Entity> {
  /** Versão do esquema persistido (padrão 1). */
  version?: number
  /** Itens iniciais (só usados quando a chave não existe). */
  seed?: () => T[]
  /** Type guard por item; falhou => backup + re-seed. */
  validate?: (value: unknown) => value is T
  /** Converte dados de versões antigas. */
  migrate?: (items: unknown[], fromVersion: number) => unknown[]
}

export interface ScopedCollection<T extends Entity, I = NewEntity<T>> {
  list(filter?: (item: T) => boolean): Promise<T[]>
  get(id: string): Promise<T | undefined>
  insert(item: I): Promise<T>
  update(id: string, patch: Partial<Omit<T, 'id'>>): Promise<T>
  upsert(item: T): Promise<T>
  remove(id: string): Promise<void>
  subscribe(cb: (event: ChangeEvent<T>) => void): Unsubscribe
}

export interface Collection<T extends Entity> extends ScopedCollection<T> {
  /** Leitura síncrona (sem latência) — útil em cálculos internos dos mocks. */
  readAll(): T[]
  replaceAll(items: T[]): Promise<void>
  clear(): Promise<void>
}

const notFound = (key: string, id: string) =>
  new ApiError(`Registro ${id} não encontrado em ${key}.`, 404, 'NOT_FOUND')

export function createCollection<T extends Entity>(
  key: string,
  options: CollectionOptions<T> = {},
): Collection<T> {
  const storageKey = STORAGE_PREFIX + key
  const version = options.version ?? 1
  const listeners = new Set<(event: ChangeEvent<T>) => void>()
  let memory: T[] | null = null // fallback quando localStorage indisponível
  let snapshot: Map<string, string> | null = null
  let channel: BroadcastChannel | null = null
  let windowHooked = false

  function trySet(k: string, v: string) {
    try {
      localStorage.setItem(k, v)
    } catch {
      /* sem espaço/permissão */
    }
  }

  function seedItems(): T[] {
    const items = options.seed ? structuredClone(options.seed()) : []
    write(items, false)
    return items
  }

  function write(items: T[], strict = true) {
    memory = items
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version, items }))
    } catch {
      if (strict && !isStorageAvailable()) return // mantém só em memória
      if (strict)
        throw new ApiError('Não foi possível salvar os dados no navegador.', 500, 'STORAGE')
    }
  }

  function isStorageAvailable(): boolean {
    try {
      localStorage.getItem(storageKey)
      return true
    } catch {
      return false
    }
  }

  function readAll(): T[] {
    let raw: string | null
    try {
      raw = localStorage.getItem(storageKey)
    } catch {
      return (memory ??= seedItems())
    }
    if (raw === null) return seedItems()

    const corrupted = () => {
      trySet(`${storageKey}:backup`, raw)
      return seedItems()
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      return corrupted()
    }
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !Array.isArray((parsed as { items?: unknown }).items) ||
      typeof (parsed as { version?: unknown }).version !== 'number'
    ) {
      return corrupted()
    }
    const env = parsed as { version: number; items: unknown[] }
    let items = env.items
    if (env.version !== version) {
      if (env.version < version && options.migrate) {
        try {
          items = options.migrate(items, env.version)
        } catch {
          return corrupted()
        }
        if (!validateAll(items)) return corrupted()
        write(items as T[], false)
        return items as T[]
      }
      return corrupted()
    }
    if (!validateAll(items)) return corrupted()
    return items as T[]
  }

  function validateAll(items: unknown[]): boolean {
    const { validate } = options
    return items.every(
      (i) =>
        typeof i === 'object' &&
        i !== null &&
        typeof (i as Entity).id === 'string' &&
        (!validate || validate(i)),
    )
  }

  // ---- tempo real
  function toSnapshot(items: T[]) {
    return new Map(items.map((i) => [i.id, JSON.stringify(i)]))
  }

  function sync() {
    if (listeners.size === 0) {
      snapshot = null
      return
    }
    const items = readAll()
    const next = toSnapshot(items)
    const prev = snapshot
    snapshot = next
    if (!prev) return
    const events: ChangeEvent<T>[] = []
    for (const item of items) {
      const before = prev.get(item.id)
      if (before === undefined) events.push({ type: 'created', item })
      else if (before !== next.get(item.id)) events.push({ type: 'updated', item })
    }
    for (const [id, json] of prev) {
      if (!next.has(id)) events.push({ type: 'deleted', item: JSON.parse(json) as T })
    }
    for (const e of events) for (const l of [...listeners]) l(structuredClone(e))
  }

  function getChannel(): BroadcastChannel | null {
    if (channel || typeof BroadcastChannel === 'undefined') return channel
    channel = new BroadcastChannel(storageKey)
    channel.onmessage = () => sync()
    return channel
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === storageKey) sync()
  }

  function afterWrite() {
    sync()
    getChannel()?.postMessage('changed')
  }

  function mutate<R>(fn: (items: T[]) => R): R {
    const items = readAll()
    const result = fn(items)
    write(items)
    afterWrite()
    return result
  }

  const col: Collection<T> = {
    readAll: () => structuredClone(readAll()),

    list: async (filter) => delay(filter ? readAll().filter(filter) : readAll()),

    get: async (id) => delay(readAll().find((i) => i.id === id)),

    insert: async (item) =>
      delay(
        mutate((items) => {
          const created = { ...item, id: item.id ?? uuid() } as T
          if (items.some((i) => i.id === created.id)) {
            throw new ApiError(`Registro ${created.id} já existe em ${key}.`, 409, 'CONFLICT')
          }
          items.push(created)
          return created
        }),
      ),

    update: async (id, patch) =>
      delay(
        mutate((items) => {
          const idx = items.findIndex((i) => i.id === id)
          if (idx === -1) throw notFound(key, id)
          const updated = { ...items[idx], ...patch, id } as T
          items[idx] = updated
          return updated
        }),
      ),

    upsert: async (item) =>
      delay(
        mutate((items) => {
          const idx = items.findIndex((i) => i.id === item.id)
          if (idx === -1) items.push(item)
          else items[idx] = item
          return item
        }),
      ),

    remove: async (id) => {
      mutate((items) => {
        const idx = items.findIndex((i) => i.id === id)
        if (idx === -1) throw notFound(key, id)
        items.splice(idx, 1)
      })
      await delay(undefined)
    },

    replaceAll: async (items) => {
      mutate((current) => {
        current.splice(0, current.length, ...structuredClone(items))
      })
      await delay(undefined)
    },

    clear: async () => {
      mutate((items) => items.splice(0, items.length))
      await delay(undefined)
    },

    subscribe: (cb) => {
      if (listeners.size === 0) {
        snapshot = toSnapshot(readAll())
        getChannel()
        if (!windowHooked && typeof window !== 'undefined') {
          window.addEventListener('storage', onStorage)
          windowHooked = true
        }
      }
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
        if (listeners.size === 0) {
          snapshot = null
          if (windowHooked) window.removeEventListener('storage', onStorage)
          windowHooked = false
        }
      }
    },
  }
  return col
}

/** Visão da coleção restrita a uma loja: filtra leituras e carimba `tenantId` nas escritas. */
export type TenantInsert<T extends TenantEntity> = Omit<NewEntity<T>, 'tenantId'> & {
  tenantId?: string
}

export function scopeToTenant<T extends TenantEntity>(
  col: Collection<T>,
  tenantId: string,
): ScopedCollection<T, TenantInsert<T>> {
  const own = (i: T | undefined): i is T => !!i && i.tenantId === tenantId
  const guard = async (id: string) => {
    const found = col.readAll().find((i) => i.id === id)
    if (!own(found)) throw new ApiError(`Registro ${id} não encontrado.`, 404, 'NOT_FOUND')
  }
  return {
    list: async (filter) => col.list((i) => i.tenantId === tenantId && (!filter || filter(i))),
    get: async (id) => {
      const item = await col.get(id)
      return own(item) ? item : undefined
    },
    insert: async (item) => col.insert({ ...item, tenantId } as NewEntity<T>),
    update: async (id, patch) => {
      await guard(id)
      return col.update(id, { ...patch, tenantId } as Partial<Omit<T, 'id'>>)
    },
    upsert: async (item) => {
      const existing = col.readAll().find((i) => i.id === item.id)
      if (existing && existing.tenantId !== tenantId) {
        throw new ApiError(`Registro ${item.id} pertence a outra loja.`, 403, 'FORBIDDEN')
      }
      return col.upsert({ ...item, tenantId })
    },
    remove: async (id) => {
      await guard(id)
      return col.remove(id)
    },
    subscribe: (cb) =>
      col.subscribe((e) => {
        if (e.item.tenantId === tenantId) cb(e)
      }),
  }
}
