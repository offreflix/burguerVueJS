import { NotImplementedError } from '@/utils/errors'

export { NotImplementedError }

/**
 * Cria um serviço onde TODO método lança `NotImplementedError('plugue o backend: <endpoint>')`
 * de forma síncrona. `endpoints` é `Record<keyof T, string>`: o compilador obriga a listar
 * (e portanto documentar) cada método do contrato.
 */
export function notImplementedService<T extends object>(endpoints: Record<keyof T, string>): T {
  const service: Record<string, unknown> = {}
  for (const [method, endpoint] of Object.entries<string>(endpoints)) {
    service[method] = () => {
      throw new NotImplementedError(`plugue o backend: ${endpoint}`)
    }
  }
  return service as T
}
