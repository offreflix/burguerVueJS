import { beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { resetMockData } from '@/services/mock'
import { resetServices } from '@/services/container'
import { useAuthAccountStore } from '@/features/auth/stores/authAccount'
import { useSessionStore } from '@/stores/session'
import AppSidebarShell from './AppSidebarShell.vue'

const stub = { template: '<i/>' }
async function setup() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/', '/admin', '/admin/menu', '/login', '/account'].map((path) => ({
      path,
      component: stub,
    })),
  })
  await router.push('/admin')
  await router.isReady()
  await useAuthAccountStore().signIn('owner@burguerstation.test', 'demo123')
  const w = mount(AppSidebarShell, {
    attachTo: document.body,
    props: {
      items: [
        { label: 'Início', to: '/admin' },
        { label: 'Cardápio', to: '/admin/menu' },
      ] as never,
      user: useSessionStore().user,
      areaLabel: 'Painel',
      rootPath: '/admin',
    },
    global: { plugins: [pinia, router] },
  })
  return { w, router }
}

beforeEach(() => {
  resetMockData()
  resetServices()
})

describe('AppSidebarShell (mobile)', () => {
  it('hambúrguer abre o drawer, foca o primeiro item e Esc fecha', async () => {
    const { w } = await setup()
    const burger = w.find('.burger')
    expect(burger.attributes('aria-expanded')).toBe('false')
    await burger.trigger('click')
    expect(burger.attributes('aria-expanded')).toBe('true')
    expect(w.find('aside').classes()).toContain('open')
    await w.find('aside').trigger('keydown', { key: 'Escape' })
    expect(burger.attributes('aria-expanded')).toBe('false')
    w.unmount()
  })

  it('Tab no último elemento volta ao primeiro (foco preso)', async () => {
    const { w } = await setup()
    await w.find('.burger').trigger('click')
    const f = w.findAll('aside a[href], aside button:not(:disabled)')
    const last = f[f.length - 1]!.element as HTMLElement
    last.focus()
    await w.find('aside').trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(f[0]!.element)
    w.unmount()
  })

  it('fecha ao navegar e ao clicar no backdrop', async () => {
    const { w, router } = await setup()
    await w.find('.burger').trigger('click')
    await router.push('/admin/menu')
    await flushPromises()
    expect(w.find('.burger').attributes('aria-expanded')).toBe('false')
    await w.find('.burger').trigger('click')
    await w.find('[data-testid="drawer-backdrop"]').trigger('click')
    expect(w.find('.burger').attributes('aria-expanded')).toBe('false')
    w.unmount()
  })

  it('"Sair da conta" faz logout e redireciona para /login', async () => {
    const { w, router } = await setup()
    const out = w.findAll('button').find((b) => b.text() === 'Sair da conta')!
    await out.trigger('click')
    await flushPromises()
    expect(useSessionStore().isAuthenticated).toBe(false)
    expect(router.currentRoute.value.path).toBe('/login')
    w.unmount()
  })

  it('menu de usuário: papel, Minha conta e Sair da conta', async () => {
    const { w, router } = await setup()
    await w.find('.trigger').trigger('click')
    expect(w.find('[role="menu"]').text()).toContain('Dono')
    expect(w.find('[role="menu"]').text()).toContain('Minha conta')
    await w.find('.mi.danger').trigger('click')
    await flushPromises()
    expect(useSessionStore().isAuthenticated).toBe(false)
    expect(router.currentRoute.value.path).toBe('/login')
    w.unmount()
  })
})
