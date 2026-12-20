import { onScopeDispose, ref, shallowRef, getCurrentScope } from 'vue'
import type { Unsubscribe } from '@/domain'
import { errorMessage } from '@/utils/errors'

export interface UseRealtimeOptions {
  /** Agrupa rajadas de eventos numa única recarga (ms). Padrão: 50. */
  debounceMs?: number
}

/**
 * Carrega dados e os recarrega sempre que o `subscribe` do serviço emitir.
 * Ex.: `useRealtime(() => orders.list(t), (cb) => orders.subscribe(t, cb))`.
 * Cancela a assinatura automaticamente ao destruir o componente/escopo.
 */
export function useRealtime<T, E = unknown>(
  load: () => Promise<T>,
  subscribe: (cb: (event: E) => void) => Unsubscribe,
  options: UseRealtimeOptions = {},
) {
  const data = shallowRef<T | undefined>(undefined)
  const loading = ref(true)
  const error = ref<string | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined
  let current = 0

  async function reload() {
    const id = ++current
    try {
      const result = await load()
      if (id === current) {
        data.value = result
        error.value = null
      }
    } catch (e) {
      if (id === current) error.value = errorMessage(e)
    } finally {
      if (id === current) loading.value = false
    }
  }

  const off = subscribe(() => {
    clearTimeout(timer)
    timer = setTimeout(() => void reload(), options.debounceMs ?? 50)
  })

  function stop() {
    clearTimeout(timer)
    off()
    current++
  }

  if (getCurrentScope()) onScopeDispose(stop)
  void reload()

  return { data, loading, error, reload, stop }
}
