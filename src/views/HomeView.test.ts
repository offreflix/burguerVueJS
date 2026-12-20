import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { resetServices } from '@/services/container'
import { resetMockData } from '@/services/mock'
import HomeView from './HomeView.vue'

async function mountHome() {
  await router.push('/')
  const w = mount(HomeView, { global: { plugins: [router, createPinia()] } })
  await flushPromises()
  await flushPromises()
  return w
}

describe('HomeView', () => {
  beforeEach(() => {
    resetMockData()
    localStorage.clear()
    setActivePinia(createPinia())
  })
  afterEach(() => resetServices())

  it('mostra destaques do cardápio e links principais', async () => {
    const w = await mountHome()
    expect(w.findAll('ul.grid li').length).toBeGreaterThan(0)
    const hrefs = w.findAll('a').map((a) => a.attributes('href'))
    for (const h of ['/burguer-station', '/inicio', '/planos', '/login']) expect(hrefs).toContain(h)
    expect(w.text()).toContain('Monte seu burger')
    w.unmount()
  })

  it('Entrar como demo (dono) leva ao painel', async () => {
    const w = await mountHome()
    const btn = w.findAll('button').find((b) => b.attributes('aria-label')?.includes('Dono'))
    expect(btn).toBeTruthy()
    await btn!.trigger('click')
    await flushPromises()
    await flushPromises()
    await vi.waitFor(() => expect(router.currentRoute.value.path).toMatch(/^\/admin/), {
      timeout: 3000,
    })
    w.unmount()
  })
})
