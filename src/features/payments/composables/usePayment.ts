import {
  computed,
  getCurrentScope,
  onScopeDispose,
  ref,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue'
import type { CreatePaymentInput, Payment, PaymentStatus } from '@/domain'
import { services } from '@/services/container'
import { useTenantStore } from '@/stores/tenant'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'

export interface UsePaymentOptions {
  /** Padrão: loja atual (tenant store) ou tenant da sessão. */
  tenantId?: MaybeRefOrGetter<string | null | undefined>
  /** Intervalo do polling de segurança (ms). 0 desliga. Padrão 4000. */
  pollMs?: number
}

export const FINAL_STATUSES: PaymentStatus[] = ['paid', 'failed', 'expired', 'refunded']

/**
 * Acompanha o pagamento de um pedido: carrega, assina `subscribe` (tempo real) + polling leve,
 * expõe contagem regressiva do Pix e ações (criar, simular — só mock).
 */
export function usePayment(
  orderId: MaybeRefOrGetter<string | null | undefined>,
  options: UsePaymentOptions = {},
) {
  const payment = shallowRef<Payment | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const nowMs = ref(Date.now())
  let off: (() => void) | null = null
  let poll: ReturnType<typeof setInterval> | null = null
  let tick: ReturnType<typeof setInterval> | null = null

  const tenantId = computed(() => {
    const explicit = toValue(options.tenantId)
    if (explicit) return explicit
    return useTenantStore().tenant?.id ?? useSessionStore().tenantId ?? null
  })

  const status = computed<PaymentStatus | null>(() => payment.value?.status ?? null)
  const isFinal = computed(() => !!status.value && FINAL_STATUSES.includes(status.value))
  const canSimulate = computed(() => typeof services.payments.simulate === 'function')
  const secondsLeft = computed(() => {
    const exp = payment.value?.pix?.expiresAt
    if (!exp || status.value !== 'pending') return 0
    return Math.max(0, Math.ceil((new Date(exp).getTime() - nowMs.value) / 1000))
  })

  function apply(p: Payment | null) {
    payment.value = p
    if (p && FINAL_STATUSES.includes(p.status)) stopPolling()
  }

  function stopPolling() {
    if (poll) clearInterval(poll)
    if (tick) clearInterval(tick)
    poll = tick = null
  }

  function startWatching(p: Payment, t: string) {
    off?.()
    off = services.payments.subscribe(t, p.id, apply)
    stopPolling()
    if (FINAL_STATUSES.includes(p.status)) return
    tick = setInterval(() => (nowMs.value = Date.now()), 1000)
    const ms = options.pollMs ?? 4000
    if (ms > 0)
      poll = setInterval(() => {
        void services.payments
          .get(t, p.id)
          .then(apply)
          .catch(() => undefined)
      }, ms)
  }

  async function refresh() {
    const t = tenantId.value
    const id = toValue(orderId)
    if (!t || !id) return null
    loading.value = true
    error.value = null
    try {
      apply(await services.payments.getByOrder(t, id))
    } catch (e) {
      error.value = errorMessage(e)
    } finally {
      loading.value = false
    }
    return payment.value
  }

  async function create(input: Omit<CreatePaymentInput, 'orderId'>) {
    const t = tenantId.value
    const id = toValue(orderId)
    if (!t || !id) throw new Error('Loja ou pedido indisponível.')
    loading.value = true
    error.value = null
    try {
      const p = await services.payments.create(t, { ...input, orderId: id })
      apply(p)
      return p
    } catch (e) {
      error.value = errorMessage(e)
      throw e
    } finally {
      loading.value = false
    }
  }

  /** SÓ MOCK. */
  async function simulate(result: 'paid' | 'failed' | 'expired') {
    const t = tenantId.value
    if (!t || !payment.value || !services.payments.simulate) return null
    try {
      const p = await services.payments.simulate(t, payment.value.id, result)
      apply(p)
      return p
    } catch (e) {
      error.value = errorMessage(e)
      return null
    }
  }

  watch(
    () => [toValue(orderId), tenantId.value] as const,
    () => void refresh(),
    { immediate: true },
  )
  watch(
    () => payment.value?.id,
    (id) => {
      const t = tenantId.value
      if (id && t && payment.value) startWatching(payment.value, t)
    },
  )
  // Pix que expirou no relógio local: confirma com o serviço.
  watch(secondsLeft, (s) => {
    if (s === 0 && payment.value?.pix && status.value === 'pending') void refresh()
  })

  function dispose() {
    off?.()
    off = null
    stopPolling()
  }
  if (getCurrentScope()) onScopeDispose(dispose)

  return {
    payment,
    status,
    loading,
    error,
    secondsLeft,
    isFinal,
    canSimulate,
    refresh,
    create,
    simulate,
    dispose,
  }
}
