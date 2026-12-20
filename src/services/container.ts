/**
 * Container de serviços: escolhe mock ou HTTP por `VITE_API_MODE` ('mock' padrão | 'http').
 *
 *   import { services } from '@/services/container'   // ou useServices()
 *   await services.orders.list(tenantId)
 *
 * Em testes: `setServices({ orders: fakeOrders })` e `resetServices()` no afterEach.
 */
import type { Services } from './contracts'
import { createHttpServices } from './http'
import { createMockServices } from './mock'

export type ApiMode = 'mock' | 'http'

export function resolveApiMode(value: unknown = import.meta.env.VITE_API_MODE): ApiMode {
  return value === 'http' ? 'http' : 'mock'
}

export function createServices(mode: ApiMode = resolveApiMode()): Services {
  return mode === 'http' ? createHttpServices() : createMockServices()
}

let current: Services | null = null
let overrides: Partial<Services> = {}

function resolve(): Services {
  current ??= createServices()
  return { ...current, ...overrides }
}

/** Instâncias atuais (respeita `setServices`). */
export function useServices(): Services {
  return resolve()
}

const keys: (keyof Services)[] = [
  'auth',
  'tenants',
  'menu',
  'orders',
  'payments',
  'delivery',
  'coupons',
  'promotions',
  'reports',
  'billing',
  'notifications',
  'analytics',
  'errors',
  'consent',
]

/** Atalho: `services.orders` sempre devolve a instância vigente (inclusive após `setServices`). */
export const services = Object.defineProperties(
  {} as Services,
  Object.fromEntries(keys.map((k) => [k, { enumerable: true, get: () => resolve()[k] }])),
) as Services

/** Sobrescreve serviços (testes, storybook, feature flags). Parcial: o resto continua igual. */
export function setServices(partial: Partial<Services>): void {
  overrides = { ...overrides, ...partial }
}

/** Remove overrides e (opcional) recria as instâncias com outro modo. */
export function resetServices(mode?: ApiMode): void {
  overrides = {}
  current = mode ? createServices(mode) : null
}
