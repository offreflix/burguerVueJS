import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Tenant } from '@/domain'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'

/** Loja atual (vitrine por slug; painel por tenantId da sessão). */
export const useTenantStore = defineStore('tenant', () => {
  const tenant = ref<Tenant | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load(loader: () => Promise<Tenant | null>) {
    loading.value = true
    error.value = null
    try {
      tenant.value = await loader()
    } catch (e) {
      tenant.value = null
      error.value = errorMessage(e)
    } finally {
      loading.value = false
    }
    return tenant.value
  }

  const loadBySlug = (slug: string) =>
    tenant.value?.slug === slug
      ? Promise.resolve(tenant.value)
      : load(() => services.tenants.getBySlug(slug))
  const loadById = (id: string) =>
    tenant.value?.id === id
      ? Promise.resolve(tenant.value)
      : load(() => services.tenants.getById(id))

  /** Recarrega do serviço (após editar a loja). */
  async function refresh() {
    const id = tenant.value?.id
    if (id) await load(() => services.tenants.getById(id))
  }

  return { tenant, loading, error, loadBySlug, loadById, refresh }
})
