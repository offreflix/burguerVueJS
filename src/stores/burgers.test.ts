import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useBurgersStore } from '@/stores/burgers'
import { useMessageStore } from '@/stores/message'
import { seedBurgers } from '@/data/seed'

const data = { name: 'Ana', bread: 'Integral', meat: 'Picanha', optionals: ['Bacon'] }

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('burgers store', () => {
  it('fetchBurgers carrega os pedidos', async () => {
    const s = useBurgersStore()
    await s.fetchBurgers()
    expect(s.burgers).toHaveLength(seedBurgers.length)
    expect(s.loading).toBe(false)
    expect(s.error).toBeNull()
  })

  it('createBurger retorna true e mostra mensagem', async () => {
    const s = useBurgersStore()
    expect(await s.createBurger(data)).toBe(true)
    expect(useMessageStore().text).toContain('N.º11')
    expect(s.submitting).toBe(false)
  })

  it('createBurger ignora chamada concorrente', async () => {
    const s = useBurgersStore()
    const [a, b] = await Promise.all([s.createBurger(data), s.createBurger(data)])
    expect([a, b]).toEqual([true, false])
  })

  it('updateStatus atualiza o item na lista', async () => {
    const s = useBurgersStore()
    await s.fetchBurgers()
    await s.updateStatus('seed-9', 'Finalizado')
    expect(s.burgers.find((b) => b.id === 'seed-9')?.status).toBe('Finalizado')
  })

  it('updateStatus com id inexistente define erro', async () => {
    const s = useBurgersStore()
    await s.updateStatus('nope', 'Finalizado')
    expect(s.error).toContain('não encontrado')
    expect(useMessageStore().text).toContain('não encontrado')
  })

  it('removeBurger remove da lista', async () => {
    const s = useBurgersStore()
    await s.fetchBurgers()
    await s.removeBurger('seed-1')
    expect(s.burgers.some((b) => b.id === 'seed-1')).toBe(false)
  })

  it('restoreBurger devolve o pedido ordenado', async () => {
    const s = useBurgersStore()
    await s.fetchBurgers()
    const first = JSON.parse(JSON.stringify(s.burgers[0]))
    await s.removeBurger(first.id)
    expect(await s.restoreBurger(first)).toBe(true)
    expect(s.burgers[0].id).toBe(first.id)
  })

  it('displayNumber retorna o número', () => {
    expect(useBurgersStore().displayNumber(seedBurgers[1])).toBe(4)
  })

  it('evento storage recarrega a lista', async () => {
    const s = useBurgersStore()
    await s.fetchBurgers()
    localStorage.setItem('burguer:burgers:v1', '[]')
    window.dispatchEvent(new StorageEvent('storage', { key: 'burguer:burgers:v1' }))
    await new Promise((r) => setTimeout(r, 300))
    expect(s.burgers).toEqual([])
  })
})
