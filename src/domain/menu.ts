import type { Cents, Id } from './common'

export interface Category {
  id: Id
  tenantId: Id
  name: string
  /** Ordem de exibição (menor primeiro). */
  order: number
  active: boolean
  /** Janela diária em que a categoria é vendida (HH:MM). Ausente = o dia todo. */
  hours?: { from: string; to: string }
}

/** Opção/adicional dentro de um grupo (ex.: "Bacon" +R$ 4,00). */
export interface ProductOption {
  id: Id
  name: string
  /** Acréscimo em centavos (0 = sem custo). */
  priceCents: Cents
  available: boolean
}

/** Grupo de opções (ex.: "Ponto da carne", "Adicionais"). */
export interface OptionGroup {
  id: Id
  name: string
  /** Mínimo de escolhas (0 = opcional; >=1 = obrigatório). */
  min: number
  /** Máximo de escolhas (1 = radio; >1 = checkbox). */
  max: number
  options: ProductOption[]
}

export interface Product {
  id: Id
  tenantId: Id
  categoryId: Id
  name: string
  description: string
  priceCents: Cents
  /** URL ou data URL. */
  image?: string
  optionGroups: OptionGroup[]
  available: boolean
  order: number
  /** Destaque na vitrine. */
  featured?: boolean
  /** Selo "mais vendido". */
  bestSeller?: boolean
  /** Produto configurável ("monte seu burger"): pão/carne/opcionais como `optionGroups`. */
  builder?: boolean
}

export interface ProductFilter {
  categoryId?: Id
  onlyAvailable?: boolean
  search?: string
}
