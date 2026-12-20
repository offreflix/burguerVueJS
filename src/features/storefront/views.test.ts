import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { resetServices } from '@/services/container'
import { resetMockData } from '@/services/mock'
import router from '@/router'
import StorefrontView from './views/StorefrontView.vue'
import CartView from './views/CartView.vue'
import { useStorefrontCartStore } from './stores/cart'

describe('vitrine', () => {
  beforeEach(() => {
    resetMockData()
    localStorage.clear()
    setActivePinia(createPinia())
  })
  afterEach(() => resetServices())

  it('lista categorias e produtos e busca', async () => {
    await router.push('/burguer-station')
    const w = mount(StorefrontView, { global: { plugins: [router, createPinia()] } })
    await flushPromises()
    await flushPromises()
    expect(w.findAll('section.cat').length).toBeGreaterThan(0)
    expect(w.find('nav[aria-label="Categorias"]').exists()).toBe(true)
    await w.find('#busca').setValue('zzzzzz-nada')
    expect(w.findAll('section.cat')).toHaveLength(0)
    w.unmount()
  })

  it('carrinho vazio mostra estado vazio', async () => {
    await router.push('/burguer-station/carrinho')
    const w = mount(CartView, { global: { plugins: [router, createPinia()] } })
    await flushPromises()
    expect(w.text()).toContain('Carrinho vazio')
    void useStorefrontCartStore
  })
})
