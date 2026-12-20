import type { Cents, Id } from './common'

export interface Address {
  /** CEP só com dígitos (8). */
  zip: string
  street: string
  number: string
  complement?: string
  neighborhood: string
  city: string
  /** UF (2 letras). */
  state: string
  lat?: number
  lng?: number
}

export interface DeliveryZone {
  id: Id
  tenantId: Id
  name: string
  /** Bairros atendidos (comparação sem acento/maiúsculas). */
  neighborhoods: string[]
  /** Prefixos de CEP atendidos (ex.: `01310`). */
  zipPrefixes: string[]
  feeCents: Cents
  minOrderCents: Cents
  etaMinutes: number
  active: boolean
}

export interface DeliveryQuote {
  available: boolean
  zoneId?: Id
  feeCents: Cents
  etaMinutes: number
  /** Motivo quando `available = false`. */
  reason?: string
}

/** Resultado de consulta de CEP (ViaCEP no backend real). */
export type CepLookup = Pick<Address, 'zip' | 'street' | 'neighborhood' | 'city' | 'state'>
