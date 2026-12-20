import type { User } from '@/domain'
import { DEMO_TENANT_ID } from './ids'

/** SÓ MOCK: senha em texto puro. O backend real usa hash (bcrypt/argon2) ou provedor de auth. */
export interface UserRecord extends User {
  password: string
}

export const DEMO_PASSWORD = 'demo123'

export function seedUsers(): UserRecord[] {
  const base = { password: DEMO_PASSWORD, createdAt: '2026-01-01T12:00:00.000Z' }
  return [
    {
      ...base,
      id: 'user-owner',
      tenantId: DEMO_TENANT_ID,
      name: 'Dona Burguer',
      email: 'owner@burguerstation.test',
      role: 'owner',
    },
    {
      ...base,
      id: 'user-staff',
      tenantId: DEMO_TENANT_ID,
      name: 'Chapeiro',
      email: 'staff@burguerstation.test',
      role: 'staff',
    },
    {
      ...base,
      id: 'user-customer',
      tenantId: null,
      name: 'Cliente Demo',
      email: 'cliente@example.test',
      phone: '11988887777',
      role: 'customer',
    },
    {
      ...base,
      id: 'user-superadmin',
      tenantId: null,
      name: 'Super Admin',
      email: 'admin@burguer.test',
      role: 'superadmin',
    },
  ]
}
