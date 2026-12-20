<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Vitrine</span>
      <h1>{{ tenant?.name ?? 'Loja' }}</h1>
      <p>Casca da vitrine pública. A feature <code>storefront</code> substitui esta página.</p>
    </header>
    <UiSpinner v-if="loading" />
    <ul v-else class="list">
      <li v-for="p in products" :key="p.id">
        <strong>{{ p.name }}</strong> — {{ formatBRL(p.priceCents) }}
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
// TODO(agent-3): storefront — substituir por vitrine real (categorias, busca, carrinho).
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import UiSpinner from '@/components/ui/UiSpinner.vue'
import { useAsync } from '@/composables/useAsync'
import { services } from '@/services/container'
import { useTenantStore } from '@/stores/tenant'
import { formatBRL } from '@/utils/format'

const route = useRoute()
const tenant = computed(() => useTenantStore().tenant)
const { data, loading } = useAsync(async () => {
  const t = await services.tenants.getBySlug(String(route.params.slug))
  return t ? services.menu.listProducts(t.id, { onlyAvailable: true }) : []
})
const products = computed(() => data.value ?? [])
</script>

<style scoped>
.list {
  display: grid;
  gap: 0.5rem;
  list-style: none;
}
</style>
