/** Identificador opaco (UUID no mock; PK no backend real). */
export type Id = string

/** Dinheiro SEMPRE em centavos (inteiro). Use `formatBRL` para exibir. */
export type Cents = number

/** Data/hora em ISO 8601 (UTC), ex.: `2026-01-31T12:00:00.000Z`. */
export type ISODateTime = string

/** Todo registro persistido tem `id`. */
export interface Entity {
  id: Id
}

/** Registro que pertence a uma loja (multi-tenant). */
export interface TenantEntity extends Entity {
  tenantId: Id
}

/** Função que cancela uma assinatura (subscribe/onChange). */
export type Unsubscribe = () => void

export interface DateRange {
  from: ISODateTime
  to: ISODateTime
}
