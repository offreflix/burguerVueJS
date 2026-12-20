import type { RouteRecordRaw } from 'vue-router'
import type { Role } from '@/domain'

export type NavArea = 'store' | 'admin' | 'platform'

export interface NavItem {
  area: NavArea
  label: string
  /**
   * Rota de destino. Pode conter `:slug`, substituído pelo slug da loja atual
   * (itens com `:slug` aparecem na vitrine da loja; sem `:slug`, na navbar global).
   */
  to: string
  /** Nome de ícone (livre; o layout decide como renderizar). */
  icon?: string
  /** Papéis que enxergam o item. Ausente = todos. */
  roles?: Role[]
  /** Ordenação (menor primeiro). Padrão 100. */
  order?: number
}

/** Contrato de uma feature (`src/features/<nome>/index.ts` exporta `default`). */
export interface FeatureManifest {
  name: string
  /**
   * Rotas com PATH ABSOLUTO (ex.: `/admin/menu`). Use `meta.layout` ('store' | 'admin' | 'platform'
   * | 'default') para escolher o layout e `meta.roles` para proteger a rota.
   */
  routes: RouteRecordRaw[]
  nav?: NavItem[]
}

export function defineFeature(manifest: FeatureManifest): FeatureManifest {
  return manifest
}

export type LayoutName = 'default' | 'store' | 'admin' | 'platform' | 'blank'
