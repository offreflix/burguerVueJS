export interface Ingredient {
  id: number
  type: string
}

export interface Ingredients {
  breads: Ingredient[]
  meats: Ingredient[]
  optionals: Ingredient[]
}

export const STATUS_VALUES = ['Solicitado', 'Em produção', 'Finalizado'] as const
export type Status = (typeof STATUS_VALUES)[number]
export const DEFAULT_STATUS: Status = 'Solicitado'

export interface StatusOption {
  id: number
  type: Status
}

export interface NewBurger {
  name: string
  bread: string
  meat: string
  optionals: string[]
}

export interface Burger extends NewBurger {
  /** Identificador único (UUID). */
  id: string
  /** Número sequencial de exibição do pedido (N.º). */
  number: number
  status: Status
}

export function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && (STATUS_VALUES as readonly string[]).includes(value)
}

export function isBurger(value: unknown): value is Burger {
  if (typeof value !== 'object' || value === null) return false
  const b = value as Record<string, unknown>
  return (
    typeof b.id === 'string' &&
    typeof b.number === 'number' &&
    typeof b.name === 'string' &&
    typeof b.bread === 'string' &&
    typeof b.meat === 'string' &&
    Array.isArray(b.optionals) &&
    b.optionals.every((o) => typeof o === 'string') &&
    isStatus(b.status)
  )
}
