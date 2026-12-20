/**
 * Registro automático de features: agrega `src/features/<nome>/index.ts` (export default
 * FeatureManifest). Adicionar uma feature = criar a pasta; nenhum arquivo central é editado.
 */
import type { RouteRecordRaw } from 'vue-router'
import type { Role } from '@/domain'
import type { FeatureManifest, NavArea, NavItem } from './types'

const modules = import.meta.glob<{ default: FeatureManifest }>('./*/index.ts', { eager: true })

export const features: FeatureManifest[] = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, m]) => m.default)
  .filter((m): m is FeatureManifest => !!m && typeof m.name === 'string')

export const featureRoutes: RouteRecordRaw[] = features.flatMap((f) => f.routes)

/** Navegação base do núcleo (as features acrescentam a sua). */
const coreNav: NavItem[] = [
  { area: 'store', label: 'Home', to: '/', order: 0 },
  { area: 'store', label: 'Pedidos', to: '/requests', order: 1 },
  {
    area: 'admin',
    label: 'Início',
    to: '/admin',
    icon: 'home',
    order: 0,
    roles: ['owner', 'staff', 'superadmin'],
  },
  {
    area: 'platform',
    label: 'Visão geral',
    to: '/platform',
    icon: 'home',
    order: 0,
    roles: ['superadmin'],
  },
]

export function allNavItems(): NavItem[] {
  return [...coreNav, ...features.flatMap((f) => f.nav ?? [])]
}

/** Itens de uma área visíveis para o papel (sem papel = só itens públicos). */
export function getNav(area: NavArea, role?: Role | null): NavItem[] {
  return allNavItems()
    .filter((i) => i.area === area && (!i.roles || (!!role && i.roles.includes(role))))
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100))
}

/** Substitui `:slug` e informa se o item depende da loja. */
export function resolveNavTo(item: NavItem, slug?: string): string {
  return slug ? item.to.replace(':slug', slug) : item.to
}

export const isTenantScoped = (item: NavItem) => item.to.includes(':slug')
