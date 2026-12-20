import { describe, it, expect, beforeEach } from 'vitest'
import { api, ApiError, STORAGE_KEY } from '@/services/api'
import { seedBurgers } from '@/data/seed'
import type { Burger } from '@/types'

const LEGACY_KEY = 'burguer:burgers'
const BACKUP_KEY = 'burguer:burgers:backup'
const SEEDED_KEY = 'burguer:seeded'

const input = {
  name: 'Ana',
  bread: 'Integral',
  meat: 'Picanha',
  optionals: ['Bacon'],
  status: 'Solicitado' as const,
}

beforeEach(() => localStorage.clear())

describe('seed', () => {
  it('semeia na primeira visita', async () => {
    const list = await api.getBurgers()
    expect(list).toEqual(seedBurgers)
    expect(localStorage.getItem(SEEDED_KEY)).toBe('1')
  })

  it('não semeia de novo depois de esvaziar', async () => {
    await api.getBurgers()
    localStorage.removeItem(STORAGE_KEY)
    expect(await api.getBurgers()).toEqual([])
  })
})

describe('createBurger', () => {
  it('cria com id e número sequencial', async () => {
    const a = await api.createBurger(input)
    expect(a.number).toBe(11) // seed vai até 10
    expect(typeof a.id).toBe('string')
    const b = await api.createBurger(input)
    expect(b.number).toBe(12)
    expect(b.id).not.toBe(a.id)
    expect((await api.getBurgers()).length).toBe(seedBurgers.length + 2)
  })
})

describe('dado corrompido', () => {
  it('faz backup do JSON inválido e re-semeia', async () => {
    localStorage.setItem(STORAGE_KEY, '{nao-json')
    const list = await api.getBurgers()
    expect(list).toEqual(seedBurgers)
    expect(localStorage.getItem(BACKUP_KEY)).toBe('{nao-json')
  })

  it('faz backup de dados com formato inválido', async () => {
    const bad = JSON.stringify([{ id: 1 }])
    localStorage.setItem(STORAGE_KEY, bad)
    expect(await api.getBurgers()).toEqual(seedBurgers)
    expect(localStorage.getItem(BACKUP_KEY)).toBe(bad)
  })
})

describe('migração da chave antiga', () => {
  it('converte id numérico em number e gera novo id', async () => {
    localStorage.setItem(
      LEGACY_KEY,
      JSON.stringify([
        {
          id: 7,
          name: 'Zé',
          bread: 'Integral',
          meat: 'Alcatra',
          optionals: [],
          status: 'Finalizado',
        },
      ]),
    )
    const list = await api.getBurgers()
    expect(list).toHaveLength(1)
    expect(list[0].number).toBe(7)
    expect(typeof list[0].id).toBe('string')
    expect(list[0].status).toBe('Finalizado')
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull()
  })

  it('usa status padrão quando ausente', async () => {
    localStorage.setItem(
      LEGACY_KEY,
      JSON.stringify([{ id: 2, name: 'Zé', bread: 'Integral', meat: 'Alcatra', optionals: [] }]),
    )
    expect((await api.getBurgers())[0].status).toBe('Solicitado')
  })

  it('legado inválido vai para backup e re-semeia', async () => {
    localStorage.setItem(LEGACY_KEY, '[{"foo":1}]')
    expect(await api.getBurgers()).toEqual(seedBurgers)
    expect(localStorage.getItem(BACKUP_KEY)).toBe('[{"foo":1}]')
  })
})

describe('update/delete/restore', () => {
  it('atualiza status', async () => {
    const res = await api.updateBurgerStatus('seed-9', 'Finalizado')
    expect(res.status).toBe('Finalizado')
    const saved = (await api.getBurgers()).find((b) => b.id === 'seed-9')
    expect(saved?.status).toBe('Finalizado')
  })

  it('update com id inexistente lança 404', async () => {
    await expect(api.updateBurgerStatus('nope', 'Finalizado')).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    })
    await expect(api.updateBurgerStatus('nope', 'Finalizado')).rejects.toBeInstanceOf(ApiError)
  })

  it('remove pedido', async () => {
    await api.deleteBurger('seed-1')
    expect((await api.getBurgers()).some((b) => b.id === 'seed-1')).toBe(false)
  })

  it('delete com id inexistente lança 404', async () => {
    await expect(api.deleteBurger('nope')).rejects.toMatchObject({ status: 404 })
  })

  it('restore reinsere ordenado e é idempotente', async () => {
    const [first] = await api.getBurgers()
    await api.deleteBurger(first.id)
    await api.restoreBurger(first as Burger)
    await api.restoreBurger(first as Burger)
    const list = await api.getBurgers()
    expect(list.filter((b) => b.id === first.id)).toHaveLength(1)
    expect(list[0].id).toBe(first.id)
  })
})
