/**
 * Cliente HTTP (fetch) para os adaptadores `src/services/http/*`.
 * Ainda SEM USO REAL: os serviços HTTP lançam NotImplementedError. Quando o backend existir,
 * cada serviço passa a chamar `client.get/post/...`.
 */
import { ApiError, type ApiErrorCode } from '@/utils/errors'

export { ApiError }

export interface HttpClientOptions {
  /** Ex.: `https://api.exemplo.com/v1` (padrão: `VITE_API_URL`). */
  baseURL?: string
  /** Lê o token de acesso atual (ex.: da sessão). */
  getToken?: () => string | null | Promise<string | null>
  /** Timeout em ms (padrão 15000). */
  timeoutMs?: number
  fetch?: typeof fetch
}

export type QueryParams = Record<string, string | number | boolean | undefined | null>

export interface HttpClient {
  get<T>(path: string, query?: QueryParams): Promise<T>
  post<T>(path: string, body?: unknown): Promise<T>
  put<T>(path: string, body?: unknown): Promise<T>
  patch<T>(path: string, body?: unknown): Promise<T>
  delete<T = void>(path: string): Promise<T>
}

const STATUS_CODE: Record<number, ApiErrorCode> = {
  400: 'VALIDATION',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION',
}

export function createHttpClient(options: HttpClientOptions = {}): HttpClient {
  const baseURL = (options.baseURL ?? import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
  const doFetch = options.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a))

  async function request<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: QueryParams,
  ): Promise<T> {
    const url = new URL(
      baseURL + path,
      typeof location !== 'undefined' ? location.origin : 'http://localhost',
    )
    for (const [k, v] of Object.entries(query ?? {})) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v))
    }
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const token = await options.getToken?.()
    if (token) headers.Authorization = `Bearer ${token}`

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000)
    let res: Response
    try {
      res = await doFetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      })
    } catch {
      throw new ApiError('Falha de conexão com o servidor.', 0, 'NETWORK')
    } finally {
      clearTimeout(timer)
    }

    const text = await res.text()
    let data: unknown
    try {
      data = text ? JSON.parse(text) : undefined
    } catch {
      data = text
    }
    if (!res.ok) {
      const message =
        typeof data === 'object' && data !== null && 'message' in data
          ? String((data as { message: unknown }).message)
          : `Erro ${res.status}`
      throw new ApiError(message, res.status, STATUS_CODE[res.status] ?? 'UNKNOWN', data)
    }
    return data as T
  }

  return {
    get: (path, query) => request('GET', path, undefined, query),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: (path) => request('DELETE', path),
  }
}
