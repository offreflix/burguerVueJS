import { computed, onScopeDispose, shallowRef, getCurrentScope, ref, type Ref } from 'vue'
import type { Plan, Subscription } from '@/domain'
import { services } from '@/services/container'
import { ApiError, errorMessage } from '@/utils/errors'
import { useEffectiveTenantId } from './composables'
import { checkLimit, type LimitCheck } from './lib/limits'
import {
  buildUsage,
  effectivePlan,
  startOfMonthISO,
  type LimitKey,
  type UsageItem,
} from './lib/plans'

export interface PlanSnapshot {
  plan: Plan | null
  subscription: Subscription | null
  plans: Plan[]
  used: Record<LimitKey, number>
}

/** Lê plano efetivo + consumo real (produtos, pedidos do mês, equipe) dos serviços. */
export async function loadPlanSnapshot(tenantId: string): Promise<PlanSnapshot> {
  const [plans, subscription, products, orders, staff] = await Promise.all([
    services.billing.listPlans(),
    services.billing.getSubscription(tenantId),
    services.menu.listProducts(tenantId),
    services.orders.list(tenantId, { from: startOfMonthISO() }),
    services.auth.listStaff(tenantId),
  ])
  return {
    plans,
    subscription,
    plan: effectivePlan(plans, subscription),
    used: {
      products: products.length,
      ordersPerMonth: orders.filter((o) => o.status !== 'cancelled').length,
      staff: staff.length,
    },
  }
}

/**
 * Checagem avulsa (sem componente), ex.: dentro de uma store antes de criar um produto:
 * `const c = await checkPlanLimit(tenantId, 'products'); if (!c.allowed) throw new Error(c.message)`.
 * O backend real DEVE reaplicar o limite.
 */
export async function checkPlanLimit(
  tenantId: string,
  key: LimitKey,
  adding = 1,
): Promise<LimitCheck> {
  const snap = await loadPlanSnapshot(tenantId)
  return checkLimit(snap.plan?.limits ?? null, key, snap.used[key], adding)
}

/** Lança `ApiError(402, FORBIDDEN)` se não couber. */
export async function assertWithinPlan(tenantId: string, key: LimitKey, adding = 1) {
  const c = await checkPlanLimit(tenantId, key, adding)
  if (!c.allowed) throw new ApiError(c.message, 402, 'FORBIDDEN')
}

/**
 * Composable de enforcement para UI:
 * ```ts
 * const limits = usePlanLimits()
 * limits.canAdd('products')        // LimitCheck síncrono (desabilite o botão "Novo produto")
 * await limits.refresh()           // após criar/remover
 * ```
 */
export function usePlanLimits(tenantIdOverride?: Ref<string | null>) {
  const effective = useEffectiveTenantId()
  const tenantId = computed(() => tenantIdOverride?.value ?? effective.value)
  const snapshot = shallowRef<PlanSnapshot | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  let seq = 0
  let disposed = false
  if (getCurrentScope()) onScopeDispose(() => (disposed = true))

  async function refresh() {
    const id = tenantId.value
    if (!id) return
    const n = ++seq
    loading.value = true
    error.value = null
    try {
      const snap = await loadPlanSnapshot(id)
      if (n === seq && !disposed) snapshot.value = snap
    } catch (e) {
      if (n === seq && !disposed) error.value = errorMessage(e)
    } finally {
      if (n === seq && !disposed) loading.value = false
    }
  }

  const plan = computed(() => snapshot.value?.plan ?? null)
  const subscription = computed(() => snapshot.value?.subscription ?? null)
  const usage = computed<UsageItem[]>(() =>
    snapshot.value?.plan ? buildUsage(snapshot.value.plan.limits, snapshot.value.used) : [],
  )

  function canAdd(key: LimitKey, adding = 1): LimitCheck {
    const s = snapshot.value
    // Enquanto carrega, não bloqueia (otimista); o backend é quem garante.
    if (!s) return checkLimit(null, key, 0, adding)
    return checkLimit(s.plan?.limits ?? null, key, s.used[key], adding)
  }

  void refresh()
  return { plan, subscription, usage, loading, error, refresh, canAdd, tenantId }
}
