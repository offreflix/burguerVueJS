import type { Cents, Id } from './common'

/** Opção escolhida (snapshot de nome/preço no momento da compra). */
export interface SelectedOption {
  groupId: Id
  optionId: Id
  name: string
  priceCents: Cents
}

export interface CartItem {
  /** Id da linha do carrinho (não é o id do produto). */
  id: Id
  productId: Id
  name: string
  /** Preço base do produto (sem opções). */
  unitPriceCents: Cents
  quantity: number
  options: SelectedOption[]
  notes?: string
}

export interface Cart {
  tenantId: Id
  items: CartItem[]
  couponCode?: string
}
