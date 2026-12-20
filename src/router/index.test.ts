import { describe, it, expect } from 'vitest'
import router from '@/router'

describe('router', () => {
  it('define título por rota', async () => {
    await router.push('/requests')
    expect(router.currentRoute.value.meta.title).toBe('Pedidos')
    expect(document.title).toBe('Pedidos | Burguer')
  })

  it('home tem título', async () => {
    await router.push('/')
    expect(document.title).toBe('Monte seu burguer | Burguer')
  })

  it('rota desconhecida cai em not-found', async () => {
    await router.push('/xyz/abc')
    expect(router.currentRoute.value.name).toBe('not-found')
    expect(document.title).toBe('Página não encontrada | Burguer')
  })
})
