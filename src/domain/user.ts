import type { Id, ISODateTime } from './common'

export const ROLES = ['owner', 'staff', 'customer', 'superadmin'] as const
export type Role = (typeof ROLES)[number]

export interface User {
  id: Id
  /** `null` para superadmin e clientes que não pertencem a uma loja. */
  tenantId: Id | null
  name: string
  email: string
  phone?: string
  role: Role
  createdAt: ISODateTime
}

export interface Session {
  /** Token opaco (JWT no backend real). */
  token: string
  user: User
  expiresAt: ISODateTime
}

export interface SignInInput {
  email: string
  password: string
}

export interface SignUpInput {
  name: string
  email: string
  password: string
  phone?: string
  /** `customer` (padrão) ou `owner` (cria também a loja `tenantName`). */
  role?: 'customer' | 'owner'
  tenantName?: string
}
