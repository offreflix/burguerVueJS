<template>
  <main>
    <UiSpinner v-if="tenantStore.loading && !tenantStore.tenant" label="Carregando loja" />
    <OrderTracker
      v-else-if="tenantStore.tenant"
      :key="orderId"
      :tenant-id="tenantStore.tenant.id"
      :slug="slug"
      :store-name="tenantStore.tenant.name"
      :order-id="orderId"
    />
  </main>
</template>

<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { UiSpinner } from '@/components/ui'
import { useTenantStore } from '@/stores/tenant'
import OrderTracker from './components/OrderTracker.vue'

const route = useRoute()
const tenantStore = useTenantStore()
const slug = computed(() => String(route.params.slug))
const orderId = computed(() => String(route.params.orderId))
watchEffect(() => void tenantStore.loadBySlug(slug.value))
</script>
