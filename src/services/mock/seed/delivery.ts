import type { DeliverySettings, DeliveryZone } from '@/domain'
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
    {
      id: 'zone-outer',
      tenantId: DEMO_TENANT_ID,
      name: 'Zona estendida',
      neighborhoods: ['Moema', 'Itaim Bibi', 'Liberdade'],
      zipPrefixes: ['04077', '04538', '01503'],
      feeCents: 1400,
      minOrderCents: 5000,
      etaMinutes: 75,
      active: true,
    },
    {
      id: 'zone-paused',
      tenantId: DEMO_TENANT_ID,
      name: 'Zona Leste (pausada)',
      neighborhoods: ['Tatuapé'],
      zipPrefixes: ['03308'],
      feeCents: 1800,
      minOrderCents: 6000,
      etaMinutes: 90,
      active: false,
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
  '04077000': {
    street: 'Avenida Ibirapuera',
    neighborhood: 'Moema',
    city: 'São Paulo',
    state: 'SP',
  },
  '04538132': {
    street: 'Avenida Brigadeiro Faria Lima',
    neighborhood: 'Itaim Bibi',
    city: 'São Paulo',
    state: 'SP',
  },
  '01503000': {
    street: 'Rua da Glória',
    neighborhood: 'Liberdade',
    city: 'São Paulo',
    state: 'SP',
  },
  '04101300': {
    street: 'Rua Domingos de Morais',
    neighborhood: 'Vila Mariana',
    city: 'São Paulo',
    state: 'SP',
  },
  '01311000': {
    street: 'Avenida Paulista',
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    state: 'SP',
  },
  '03308000': { street: 'Rua Tuiuti', neighborhood: 'Tatuapé', city: 'São Paulo', state: 'SP' },
  '20040020': {
    street: 'Rua da Assembleia',
    neighborhood: 'Centro',
    city: 'Rio de Janeiro',
    state: 'RJ',
  },
}

/** Padrão de configurações de entrega (usado quando a loja ainda não salvou). */
export function defaultDeliverySettings(tenantId: string): DeliverySettings {
  return {
    id: tenantId,
    tenantId,
    pickupEnabled: true,
    deliveryEnabled: true,
    pickupAddress: 'Av. Paulista, 1000 - Bela Vista, São Paulo/SP',
    freeShippingAboveCents: 8000,
    prepMinutes: 20,
  }
}
