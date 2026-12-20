import { onScopeDispose, ref, shallowRef, getCurrentScope } from 'vue'
import { errorMessage } from '@/utils/errors'

export interface UseAsyncOptions {
  /** Executa já na criação (padrão: `true`). */
  immediate?: boolean
}

/**
 * Executa uma função assíncrona e expõe `data`, `loading` e `error`.
 * Chamadas concorrentes: só o resultado da MAIS RECENTE é aplicado.
 */
export function useAsync<T, A extends unknown[] = []>(
  fn: (...args: A) => Promise<T>,
  options: UseAsyncOptions = {},
) {
  const data = shallowRef<T | undefined>(undefined)
  const error = ref<string | null>(null)
  const loading = ref(false)
  let current = 0
  let disposed = false

  async function run(...args: A): Promise<T | undefined> {
    const id = ++current
    loading.value = true
    error.value = null
    try {
      const result = await fn(...args)
      if (id === current && !disposed) data.value = result
      return result
    } catch (e) {
      if (id === current && !disposed) error.value = errorMessage(e)
      return undefined
    } finally {
      if (id === current && !disposed) loading.value = false
    }
  }

  if (getCurrentScope()) onScopeDispose(() => (disposed = true))
  if (options.immediate !== false) void (run as () => Promise<T | undefined>)()

  return { data, error, loading, run }
}
