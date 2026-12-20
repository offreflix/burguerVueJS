/**
 * Definição ÚNICA de cada coleção mock (chave, versão, validação, seed).
 * Serviços mock que precisam de dados de outro domínio usam estas funções
 * (ex.: relatórios leem pedidos) em vez de recriar a coleção.
 */
import type {
  Category,
  ConsentRecord,
  Coupon,
  DeliverySettings,
  DeliveryZone,
  BillingPaymentMethod,
  Invoice,
  Notification,
  Order,
  Payment,
  Plan,
  Product,
  Promotion,
  Session,
  Subscription,
  Tenant,
} from '@/domain'
import { isOrderStatus } from '@/domain'
import { createCollection, STORAGE_PREFIX, type Collection } from './collection'
import {
  seedCategories,
  seedCoupons,
  seedInvoices,
  seedOrders,
  seedPlans,
  seedProducts,
  seedPromotions,
  seedSubscriptions,
  seedTenants,
  seedUsers,
  seedZones,
  type UserRecord,
} from './seed'

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const str = (v: unknown) => typeof v === 'string'

let cache: Partial<Record<string, Collection<never>>> = {}

function memo<T extends { id: string }>(name: string, make: () => Collection<T>): Collection<T> {
  return (cache[name] ??= make() as unknown as Collection<never>) as unknown as Collection<T>
}

export const tenantsCol = () =>
  memo<Tenant>('tenants', () =>
    createCollection<Tenant>('tenants', {
      seed: seedTenants,
      validate: (v): v is Tenant => isObj(v) && str(v.slug) && str(v.name) && str(v.planId),
    }),
  )

export const usersCol = () =>
  memo<UserRecord>('users', () =>
    createCollection<UserRecord>('users', {
      seed: seedUsers,
      validate: (v): v is UserRecord => isObj(v) && str(v.email) && str(v.role),
    }),
  )

/** Sessão atual: no máximo um registro com id `current`. */
export const sessionCol = () =>
  memo<Session & { id: string }>('session', () =>
    createCollection<Session & { id: string }>('session'),
  )

export const categoriesCol = () =>
  memo<Category>('categories', () =>
    createCollection<Category>('categories', {
      seed: seedCategories,
      validate: (v): v is Category => isObj(v) && str(v.tenantId) && str(v.name),
    }),
  )

export const productsCol = () =>
  memo<Product>('products', () =>
    createCollection<Product>('products', {
      seed: seedProducts,
      validate: (v): v is Product =>
        isObj(v) && str(v.tenantId) && str(v.name) && typeof v.priceCents === 'number',
    }),
  )

export const ordersCol = () =>
  memo<Order>('orders', () =>
    createCollection<Order>('orders', {
      seed: seedOrders,
      validate: (v): v is Order =>
        isObj(v) && str(v.tenantId) && typeof v.number === 'number' && isOrderStatus(v.status),
    }),
  )

export const paymentsCol = () =>
  memo<Payment>('payments', () => createCollection<Payment>('payments'))

export const zonesCol = () =>
  memo<DeliveryZone>('zones', () => createCollection<DeliveryZone>('zones', { seed: seedZones }))

export const deliverySettingsCol = () =>
  memo<DeliverySettings>('delivery-settings', () =>
    createCollection<DeliverySettings>('delivery-settings'),
  )

export const couponsCol = () =>
  memo<Coupon>('coupons', () => createCollection<Coupon>('coupons', { seed: seedCoupons }))

export const promotionsCol = () =>
  memo<Promotion>('promotions', () =>
    createCollection<Promotion>('promotions', { seed: seedPromotions }),
  )

export const plansCol = () =>
  memo<Plan>('plans', () => createCollection<Plan>('plans', { seed: seedPlans }))

export const subscriptionsCol = () =>
  memo<Subscription>('subscriptions', () =>
    createCollection<Subscription>('subscriptions', { seed: seedSubscriptions }),
  )

export const invoicesCol = () =>
  memo<Invoice>('invoices', () => createCollection<Invoice>('invoices', { seed: seedInvoices }))

export const billingPaymentMethodsCol = () =>
  memo<BillingPaymentMethod>('billing-payment-methods', () =>
    createCollection<BillingPaymentMethod>('billing-payment-methods'),
  )

export const notificationsCol = () =>
  memo<Notification>('notifications', () => createCollection<Notification>('notifications'))

export const consentsCol = () =>
  memo<ConsentRecord>('consents', () => createCollection<ConsentRecord>('consents'))

/** Apaga TODOS os dados mock (botão "resetar demo" / testes). */
export function resetMockData() {
  cache = {}
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(STORAGE_PREFIX)) keys.push(k)
    }
    keys.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* ignora */
  }
}
