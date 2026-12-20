import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useTenantStore } from '@/stores/tenant'
import { useStorefrontCartStore } from '../stores/cart'
import { getOpenStatus } from './hours'

/** Loja atual (por slug da rota), carrinho carregado e status aberto/fechado. */
export function useStoreContext() {
  const route = useRoute()
  const tenantStore = useTenantStore()
  const cart = useStorefrontCartStore()
  const slug = computed(() => String(route.params.slug ?? ''))
  const tenant = computed(() =>
    tenantStore.tenant?.slug === slug.value ? tenantStore.tenant : null,
  )
  const status = computed(() => (tenant.value ? getOpenStatus(tenant.value) : null))

  watch(
    slug,
    async (s) => {
      if (!s) return
      const t = await tenantStore.loadBySlug(s)
      if (t) {
        cart.load(t.id)
        await cart.refreshPromotions()
      }
    },
    { immediate: true },
  )
  return { slug, tenant, status, cart, tenantStore }
}
