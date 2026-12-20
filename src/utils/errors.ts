export type ApiErrorCode = 'NOT_FOUND' | 'STORAGE' | 'VALIDATION' | 'BUSY'

export class ApiError extends Error {
  status: number
  code: ApiErrorCode

  constructor(message: string, status: number, code: ApiErrorCode) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Erro inesperado.'
}
