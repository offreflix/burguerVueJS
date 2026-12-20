import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { resetServices, services } from '@/services/container'
import { resetMockData } from '@/services/mock'
import { useSessionStore } from '@/stores/session'
import KitchenBoardView from './KitchenBoardView.vue'

const T = 'tenant-burguer-station'

async function setup() {
  const session = useSessionStore()
  await session.init()
  const w = mount(KitchenBoardView, { attachTo: document.body })
  await flushPromises()
  return w
}

beforeEach(async () => {
  resetMockData()
  resetServices()
  setActivePinia(createPinia())
  await services.auth.signIn({ email: 'owner@burguerstation.test', password: 'demo123' })
})
afterEach(() => {
  resetMockData()
  resetServices()
  document.body.innerHTML = ''
})

describe('KitchenBoardView', () => {
  it('mostra pedidos do seed nas colunas e avança o status', async () => {
    const w = await setup()
    expect(w.text()).toContain('Recebido')
    expect(w.text()).toContain('Diego')
    const btn = w.findAll('button').find((b) => b.text() === 'Iniciar preparo')
    expect(btn).toBeTruthy()
    await btn!.trigger('click')
    await flushPromises()
    await new Promise((r) => setTimeout(r, 60))
    await flushPromises()
    const orders = await services.orders.list(T)
    expect(orders.find((o) => o.number === 4)?.status).toBe('preparing')
    w.unmount()
  })

  it('reage a pedido novo em tempo real (outra aba/cliente)', async () => {
    const w = await setup()
    expect(w.text()).not.toContain('Fulano Novo')
    await services.orders.create(T, {
      items: [{ productId: 'p', name: 'X', unitPriceCents: 1000, quantity: 1, options: [] }],
      customer: { name: 'Fulano Novo', phone: '11900000000' },
      delivery: { type: 'pickup', feeCents: 0 },
      payment: { method: 'cash' },
    })
    await new Promise((r) => setTimeout(r, 80))
    await flushPromises()
    expect(w.text()).toContain('Fulano Novo')
    expect(w.text()).toContain('Novo pedido número')
    w.unmount()
  })
})
