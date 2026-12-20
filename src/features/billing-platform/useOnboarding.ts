import { computed, ref, watch } from 'vue'
import { services } from '@/services/container'
import { STORAGE_PREFIX } from '@/services/mock/collection'
import { errorMessage } from '@/utils/errors'
import { useEffectiveTenantId } from './composables'
import {
  buildOnboarding,
  onboardingProgress,
  type OnboardingStep,
  type OnboardingStepId,
} from './lib/onboarding'

type Manual = Partial<Record<OnboardingStepId, boolean>>
const key = (tenantId: string) => `${STORAGE_PREFIX}onboarding:${tenantId}`

function readManual(tenantId: string): Manual {
  try {
    return JSON.parse(localStorage.getItem(key(tenantId)) ?? '{}') as Manual
  } catch {
    return {}
  }
}

/**
 * Checklist de onboarding. Passos de loja/produto/horário/entrega são DERIVADOS dos serviços
 * reais; pagamento e publicação são marcados manualmente (persistidos por loja em localStorage —
 * backend real: coluna `onboarding` em `tenants`).
 */
export function useOnboarding() {
  const tenantId = useEffectiveTenantId()
  const steps = ref<OnboardingStep[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function refresh() {
    const id = tenantId.value
    if (!id) return
    loading.value = true
    error.value = null
    try {
      const [tenant, products, zones] = await Promise.all([
        services.tenants.getById(id),
        services.menu.listProducts(id),
        services.delivery.listZones(id),
      ])
      steps.value = buildOnboarding({
        tenant,
        productCount: products.length,
        zoneCount: zones.length,
        manual: readManual(id),
      })
    } catch (e) {
      error.value = errorMessage(e)
    } finally {
      loading.value = false
    }
  }

  function mark(stepId: OnboardingStepId, value = true) {
    const id = tenantId.value
    if (!id) return
    try {
      localStorage.setItem(key(id), JSON.stringify({ ...readManual(id), [stepId]: value }))
    } catch {
      /* storage indisponível */
    }
    return refresh()
  }

  /** Publicar = ativar a loja e tirar da pausa (TenantService.update). */
  async function publish() {
    const id = tenantId.value
    if (!id) return
    await services.tenants.update(id, { status: 'active', paused: false })
    await mark('publish')
  }

  watch(tenantId, () => void refresh(), { immediate: true })
  const progress = computed(() => (steps.value.length ? onboardingProgress(steps.value) : null))
  return { steps, progress, loading, error, refresh, mark, publish }
}
