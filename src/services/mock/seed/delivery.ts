import type { DeliveryZone } from '@/domain'
import { DEMO_TENANT_ID } from './ids'

export function seedZones(): DeliveryZone[] {
  return [
    {
      id: 'zone-near',
      tenantId: DEMO_TENANT_ID,
      name: 'Região central',
      neighborhoods: ['Bela Vista', 'Consolação'],
      zipPrefixes: ['01310', '01311', '01414'],
      feeCents: 500,
      minOrderCents: 2000,
      etaMinutes: 35,
      active: true,
    },
    {
      id: 'zone-far',
      tenantId: DEMO_TENANT_ID,
      name: 'Zona ampliada',
      neighborhoods: ['Pinheiros', 'Vila Mariana'],
      zipPrefixes: ['05400', '04101'],
      feeCents: 900,
      minOrderCents: 3500,
      etaMinutes: 55,
      active: true,
    },
  ]
}

/** CEPs conhecidos pelo mock (o real consulta ViaCEP). */
export const CEP_DB: Record<
  string,
  { street: string; neighborhood: string; city: string; state: string }
> = {
  '01310100': {
    street: 'Avenida Paulista',
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    state: 'SP',
  },
  '01414001': { street: 'Rua Augusta', neighborhood: 'Consolação', city: 'São Paulo', state: 'SP' },
  '05400000': {
    street: 'Rua dos Pinheiros',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    state: 'SP',
  },
  '20040020': {
    street: 'Rua da Assembleia',
    neighborhood: 'Centro',
    city: 'Rio de Janeiro',
    state: 'RJ',
  },
}
