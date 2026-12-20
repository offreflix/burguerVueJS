import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import router from '@/router'
import { features, getNav } from '@/features/registry'
import { resetServices, services } from '@/services/container'
import { resetMockData } from '@/services/mock'
import { DEMO_PASSWORD } from '@/services/mock/seed'

beforeEach(() => resetMockData())
afterEach(() => resetServices())

describe('registry de features', () => {
  it('descobre as 10 features e agrega nav do núcleo', () => {
    expect(features.map((f) => f.name).sort()).toEqual([
      'auth',
      'billing-platform',
      'delivery',
      'kitchen',
      'launch',
      'menu-admin',
      'payments',
      'promos-reports',
      'storefront',
      'tracking',
    ])
    expect(getNav('store').map((i) => i.label)).toEqual(['Home', 'Pedidos'])
  })

  it('nav filtra por papel', () => {
    expect(getNav('admin')).toHaveLength(0)
    expect(getNav('admin', 'owner').map((i) => i.to)).toContain('/admin')
    expect(getNav('platform', 'owner')).toHaveLength(0)
    expect(getNav('platform', 'superadmin')).toHaveLength(1)
  })
})

describe('guards', () => {
  it('sem sessão, /admin redireciona para /login com redirect', async () => {
    await router.push('/admin')
    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query.redirect).toBe('/admin')
  })

  it('owner acessa /admin mas não /platform', async () => {
    await services.auth.signIn({ email: 'owner@burguerstation.test', password: DEMO_PASSWORD })
    await router.push('/admin')
    expect(router.currentRoute.value.name).toBe('admin-home')
    await router.push('/platform')
    expect(router.currentRoute.value.name).toBe('forbidden')
  })

  it('superadmin acessa /platform', async () => {
    await services.auth.signIn({ email: 'admin@burguer.test', password: DEMO_PASSWORD })
    await router.push('/platform')
    expect(router.currentRoute.value.name).toBe('platform-home')
  })

  it('vitrine: slug existente abre, inexistente cai em not-found', async () => {
    await router.push('/burguer-station')
    expect(router.currentRoute.value.name).toBe('store-home')
    await router.push('/loja-que-nao-existe')
    expect(router.currentRoute.value.name).toBe('not-found')
  })
})
