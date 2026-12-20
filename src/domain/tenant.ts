import type { Id, ISODateTime } from './common'

export type TenantStatus = 'trial' | 'active' | 'suspended' | 'closed'

export interface TenantTheme {
  /** Cor principal (qualquer cor CSS; ex.: `oklch(0.6 0.2 30)` ou `#e11d48`). */
  primary: string
  /** Texto sobre a cor principal. */
  primaryForeground?: string
  /** Imagem de capa/banner (URL ou data URL). */
  cover?: string
}

/** Horário de funcionamento de um dia da semana (0 = domingo ... 6 = sábado). */
export interface BusinessHours {
  weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6
  /** `HH:mm` (24h). */
  open: string
  close: string
  closed?: boolean
}

export interface TenantContact {
  phone?: string
  whatsapp?: string
  email?: string
  address?: string
}

export interface Tenant {
  id: Id
  /** Parte da URL pública: `/:slug`. Único, minúsculo, sem espaços. */
  slug: string
  name: string
  /** URL ou data URL do logotipo. */
  logo?: string
  theme: TenantTheme
  hours: BusinessHours[]
  planId: Id
  status: TenantStatus
  contact: TenantContact
  /** Pausa manual de pedidos (loja "fechada" mesmo dentro do horário). */
  paused?: boolean
  createdAt: ISODateTime
}

export type CreateTenantInput = Pick<Tenant, 'name' | 'slug'> &
  Partial<Pick<Tenant, 'logo' | 'theme' | 'hours' | 'planId' | 'contact'>>
