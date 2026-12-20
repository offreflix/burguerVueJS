export type ApiErrorCode =
  | 'NOT_FOUND'
  | 'STORAGE'
  | 'VALIDATION'
  | 'BUSY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'NETWORK'
  | 'NOT_IMPLEMENTED'
  | 'UNKNOWN'

export class ApiError extends Error {
  status: number
  code: ApiErrorCode
  /** Corpo/detalhes devolvidos pelo backend (quando houver). */
  details?: unknown

  constructor(message: string, status: number, code: ApiErrorCode, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

/** Lançado pelos adaptadores HTTP ainda não implementados. */
export class NotImplementedError extends ApiError {
  constructor(message: string) {
    super(message, 501, 'NOT_IMPLEMENTED')
    this.name = 'NotImplementedError'
  }
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Erro inesperado.'
}
