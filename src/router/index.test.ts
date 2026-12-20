import { describe, it, expect } from 'vitest'
import router from '@/router'

describe('router', () => {
  it('/requests redireciona para /admin/orders', async () => {
    await router.push('/requests')
    expect(router.currentRoute.value.path).not.toBe('/requests')
    expect(router.currentRoute.value.fullPath).toMatch(/orders|login/)
  })

  it('home tem título', async () => {
    await router.push('/')
    expect(document.title).toBe('Início | Burguer')
  })

  it('rota desconhecida cai em not-found', async () => {
    await router.push('/xyz/abc')
    expect(router.currentRoute.value.name).toBe('not-found')
    expect(document.title).toBe('Página não encontrada | Burguer')
  })
})
