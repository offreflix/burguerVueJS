import { beforeEach, describe, expect, it } from 'vitest'
import { createCollection, scopeToTenant, STORAGE_PREFIX, type ChangeEvent } from './collection'

interface Item {
  id: string
  tenantId: string
  name: string
}

const KEY = `${STORAGE_PREFIX}items`
const flush = () => new Promise((r) => setTimeout(r, 20))

beforeEach(() => localStorage.clear())

describe('createCollection', () => {
  it('semeia só quando a chave não existe', async () => {
    const seed = () => [{ id: 'a', tenantId: 't', name: 'A' }]
    const col = createCollection<Item>('items', { seed })
    expect(await col.list()).toHaveLength(1)
    await col.clear()
    expect(await createCollection<Item>('items', { seed }).list()).toEqual([])
  })

  it('insert gera uuid, update/remove validam existência', async () => {
    const col = createCollection<Item>('items')
    const a = await col.insert({ tenantId: 't', name: 'A' })
    expect(a.id).toMatch(/^[0-9a-f-]{36}$/)
    expect((await col.update(a.id, { name: 'B' })).name).toBe('B')
    await expect(col.update('nope', { name: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' })
    await col.remove(a.id)
    await expect(col.remove(a.id)).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('retorna cópias (mutar o resultado não altera o armazenamento)', async () => {
    const col = createCollection<Item>('items')
    const a = await col.insert({ tenantId: 't', name: 'A' })
    a.name = 'mutado'
    expect((await col.get(a.id))?.name).toBe('A')
  })

  it('id duplicado gera CONFLICT', async () => {
    const col = createCollection<Item>('items')
    await col.insert({ id: 'x', tenantId: 't', name: 'A' })
    await expect(col.insert({ id: 'x', tenantId: 't', name: 'B' })).rejects.toMatchObject({
      code: 'CONFLICT',
    })
  })

  it('dado corrompido vai para backup e re-semeia', async () => {
    localStorage.setItem(KEY, '{nao-json')
    const col = createCollection<Item>('items', {
      seed: () => [{ id: 's', tenantId: 't', name: 'S' }],
    })
    expect(await col.list()).toHaveLength(1)
    expect(localStorage.getItem(`${KEY}:backup`)).toBe('{nao-json')
  })

  it('validate inválido => backup + re-seed', async () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, items: [{ id: 'a' }] }))
    const col = createCollection<Item>('items', {
      seed: () => [],
      validate: (v): v is Item => typeof (v as Item).name === 'string',
    })
    expect(await col.list()).toEqual([])
    expect(localStorage.getItem(`${KEY}:backup`)).not.toBeNull()
  })

  it('migra versões antigas', async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ version: 1, items: [{ id: 'a', tenantId: 't', title: 'Velho' }] }),
    )
    const col = createCollection<Item>('items', {
      version: 2,
      migrate: (items) =>
        (items as { id: string; tenantId: string; title: string }[]).map((i) => ({
          id: i.id,
          tenantId: i.tenantId,
          name: i.title,
        })),
    })
    expect((await col.list())[0]?.name).toBe('Velho')
    expect(JSON.parse(localStorage.getItem(KEY)!).version).toBe(2)
  })

  it('subscribe recebe created/updated/deleted', async () => {
    const col = createCollection<Item>('items')
    const events: ChangeEvent<Item>[] = []
    const off = col.subscribe((e) => events.push(e))
    const a = await col.insert({ tenantId: 't', name: 'A' })
    await col.update(a.id, { name: 'B' })
    await col.remove(a.id)
    off()
    await col.insert({ tenantId: 't', name: 'ignorado' })
    expect(events.map((e) => e.type)).toEqual(['created', 'updated', 'deleted'])
  })

  it('evento storage de outra aba dispara subscribe (diff)', async () => {
    const col = createCollection<Item>('items')
    const events: ChangeEvent<Item>[] = []
    col.subscribe((e) => events.push(e))
    localStorage.setItem(
      KEY,
      JSON.stringify({ version: 1, items: [{ id: 'z', tenantId: 't', name: 'Z' }] }),
    )
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }))
    await flush()
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ type: 'created', item: { id: 'z' } })
  })
})

describe('scopeToTenant', () => {
  it('isola leituras e escritas por loja', async () => {
    const col = createCollection<Item>('items')
    const a = scopeToTenant(col, 'A')
    const b = scopeToTenant(col, 'B')
    const item = await a.insert({ name: 'só da A' })
    expect(item.tenantId).toBe('A')
    expect(await b.list()).toEqual([])
    expect(await b.get(item.id)).toBeUndefined()
    await expect(b.update(item.id, { name: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' })
    await expect(b.remove(item.id)).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('subscribe só entrega eventos da própria loja', async () => {
    const col = createCollection<Item>('items')
    const seen: string[] = []
    scopeToTenant(col, 'A').subscribe((e) => seen.push(e.item.name))
    await scopeToTenant(col, 'B').insert({ name: 'b' })
    await scopeToTenant(col, 'A').insert({ name: 'a' })
    expect(seen).toEqual(['a'])
  })
})
