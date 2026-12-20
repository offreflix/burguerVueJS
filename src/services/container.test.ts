import { afterEach, describe, expect, it } from 'vitest'
import { NotImplementedError } from '@/utils/errors'
import {
  createServices,
  resetServices,
  resolveApiMode,
  services,
  setServices,
  useServices,
} from './container'
import type { OrderService } from './contracts'

afterEach(() => resetServices())

describe('container', () => {
  it('modo padrão é mock', () => {
    expect(resolveApiMode(undefined)).toBe('mock')
    expect(resolveApiMode('http')).toBe('http')
    expect(resolveApiMode('qualquer')).toBe('mock')
  })

  it('setServices sobrescreve parcialmente e resetServices restaura', async () => {
    const fake = { list: async () => [] } as unknown as OrderService
    setServices({ orders: fake })
    expect(services.orders).toBe(fake)
    expect(useServices().orders).toBe(fake)
    expect(services.tenants).toBeDefined()
    resetServices()
    expect(services.orders).not.toBe(fake)
  })

  it('adaptadores http lançam NotImplementedError com o endpoint', () => {
    const http = createServices('http')
    expect(() => http.orders.list('t')).toThrowError(NotImplementedError)
    expect(() => http.orders.list('t')).toThrowError(
      /plugue o backend: GET \/tenants\/:tenantId\/orders/,
    )
    expect(http.payments.simulate).toBeUndefined()
  })
})
