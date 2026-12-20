import { computed, onScopeDispose, ref, type Ref } from 'vue'
import type { Order, OrderEvent, OrderStatus } from '@/domain'
import { services } from '@/services/container'
import { useRealtime } from '@/composables/useRealtime'
import { errorMessage } from '@/utils/errors'
import { ACTIVE_STATUSES, isLate } from './kitchenLogic'

export interface KitchenBoardOptions {
  tenantId: Ref<string | null>
  /** Usuário que está operando (gravado no histórico do pedido). */
  actor?: Ref<string | undefined>
  /** Chamado quando chega um pedido novo (não no carregamento inicial). */
  onNewOrder?: (order: Order) => void
}

/** Estado do quadro: carrega pedidos, reage ao tempo real e executa as ações. */
export function useKitchenBoard(options: KitchenBoardOptions) {
  const { tenantId } = options
  const now = ref(Date.now())
  const actionError = ref<string | null>(null)
  const busyId = ref<string | null>(null)

  const timer = setInterval(() => (now.value = Date.now()), 30_000)
  onScopeDispose(() => clearInterval(timer))

  const known = new Set<string>()
  let primed = false

  const rt = useRealtime<Order[], OrderEvent>(
    async () => {
      const t = tenantId.value
      if (!t) return []
      const list = await services.orders.list(t)
      // O primeiro carregamento só "memoriza" os ids: nada de bipe para pedidos já existentes.
      if (!primed) {
        list.forEach((o) => known.add(o.id))
        primed = true
      }
      return list
    },
    (cb) => {
      const t = tenantId.value
      if (!t) return () => undefined
      return services.orders.subscribe(t, (e) => {
        if (e.type === 'created' && primed && !known.has(e.order.id)) {
          known.add(e.order.id)
          options.onNewOrder?.(e.order)
        }
        cb(e)
      })
    },
    { debounceMs: 20 },
  )

  const orders = computed<Order[]>(() => rt.data.value ?? [])
  const newCount = computed(() => orders.value.filter((o) => o.status === 'received').length)
  const activeCount = computed(
    () => orders.value.filter((o) => ACTIVE_STATUSES.includes(o.status)).length,
  )
  const lateCount = computed(() => orders.value.filter((o) => isLate(o, now.value)).length)

  async function run(order: Order, action: (t: string) => Promise<Order>): Promise<boolean> {
    const t = tenantId.value
    if (!t || busyId.value) return false
    busyId.value = order.id
    actionError.value = null
    try {
      await action(t)
      await rt.reload()
      return true
    } catch (e) {
      actionError.value = errorMessage(e)
      await rt.reload()
      return false
    } finally {
      busyId.value = null
    }
  }

  const advance = (order: Order, to: OrderStatus) =>
    run(order, (t) => services.orders.updateStatus(t, order.id, to, { by: options.actor?.value }))

  const cancel = (order: Order, reason: string) =>
    run(order, (t) => services.orders.cancel(t, order.id, reason.trim() || undefined))

  return {
    orders,
    loading: rt.loading,
    error: rt.error,
    reload: rt.reload,
    now,
    newCount,
    activeCount,
    lateCount,
    actionError,
    busyId,
    advance,
    cancel,
  }
}
