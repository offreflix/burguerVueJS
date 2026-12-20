import { computed, ref } from 'vue'
import type { Invoice, Plan, Subscription, Tenant } from '@/domain'
import { services } from '@/services/container'
import { STORAGE_PREFIX } from '@/services/mock/collection'
import { errorMessage } from '@/utils/errors'
import {
  computeMetrics,
  healthOf,
  monthlyRecurring,
  simulatedStores,
  type StoreRow,
} from './lib/platform'

const SIM_KEY = `${STORAGE_PREFIX}platform:sim-suspended`

function readSuspended(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SIM_KEY) ?? '[]') as string[]
  } catch {
    return []
  }
}

export async function loadStoreRows(): Promise<{ rows: StoreRow[]; overdueCents: number }> {
  const [tenants, plans, subs] = await Promise.all([
    services.tenants.list(),
    services.billing.listPlans(),
    services.billing.listSubscriptions(),
  ])
  const planById = new Map<string, Plan>(plans.map((p) => [p.id, p]))
  const subByTenant = new Map<string, Subscription>(subs.map((s) => [s.tenantId, s]))
  let overdueCents = 0
  const rows = await Promise.all(
    tenants.map(async (t: Tenant): Promise<StoreRow> => {
      const [orders, invoices] = await Promise.all([
        services.orders.list(t.id),
        services.billing.listInvoices(t.id),
      ])
      const valid = orders.filter((o) => o.status !== 'cancelled')
      const sub = subByTenant.get(t.id) ?? null
      const now = Date.now()
      overdueCents += invoices
        .filter((i: Invoice) => i.status === 'open' && new Date(i.dueAt).getTime() < now)
        .reduce((s, i) => s + i.amountCents, 0)
      return {
        id: t.id,
        name: t.name,
        slug: t.slug,
        status: t.status,
        planId: t.planId,
        planName: planById.get(t.planId)?.name ?? '—',
        subStatus: sub?.status ?? null,
        mrrCents: monthlyRecurring(planById.get(t.planId), sub),
        revenueCents: valid.reduce((s, o) => s + o.totals.totalCents, 0),
        ordersCount: valid.length,
        health: healthOf(t.status, sub),
        createdAt: t.createdAt,
        simulated: false,
      }
    }),
  )
  return { rows, overdueCents }
}

/** Lojas (reais + simuladas) e métricas SaaS para o painel /platform. */
export function usePlatformStores() {
  const real = ref<StoreRow[]>([])
  const overdue = ref(0)
  const suspendedSim = ref<string[]>(readSuspended())
  const includeSimulated = ref(true)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const rows = computed<StoreRow[]>(() => {
    const sims = includeSimulated.value
      ? simulatedStores().map((s) =>
          suspendedSim.value.includes(s.id)
            ? { ...s, status: 'suspended' as const, health: 'suspended' as const, mrrCents: 0 }
            : s,
        )
      : []
    return [...real.value, ...sims]
  })
  const metrics = computed(() => {
    const simOverdue = includeSimulated.value ? 9900 : 0 // 1 fatura em atraso simulada
    return computeMetrics(rows.value, overdue.value + simOverdue)
  })

  async function refresh() {
    loading.value = true
    error.value = null
    try {
      const r = await loadStoreRows()
      real.value = r.rows
      overdue.value = r.overdueCents
    } catch (e) {
      error.value = errorMessage(e)
    } finally {
      loading.value = false
    }
  }

  async function setSuspended(row: StoreRow, suspended: boolean) {
    try {
      if (row.simulated) {
        suspendedSim.value = suspended
          ? [...new Set([...suspendedSim.value, row.id])]
          : suspendedSim.value.filter((i) => i !== row.id)
        localStorage.setItem(SIM_KEY, JSON.stringify(suspendedSim.value))
      } else {
        await services.tenants.setStatus(row.id, suspended ? 'suspended' : 'active')
        await refresh()
      }
    } catch (e) {
      error.value = errorMessage(e)
    }
  }

  void refresh()
  return { rows, metrics, loading, error, includeSimulated, refresh, setSuspended }
}
