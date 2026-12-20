<template>
  <main class="wrap">
    <h1>Meus pedidos</h1>
    <form class="search" @submit.prevent="search">
      <UiField v-slot="{ id, describedBy }" label="Telefone usado no pedido" :error="err">
        <input
          :id="id"
          v-model="phone"
          class="control"
          type="tel"
          inputmode="tel"
          autocomplete="tel"
          placeholder="(11) 98888-7777"
          :aria-describedby="describedBy"
        />
      </UiField>
      <UiButton type="submit" :loading="loading">Buscar</UiButton>
    </form>
    <p class="note">
      Demo: a busca por telefone é simulada. Em produção exige verificação por código (OTP).
    </p>

    <template v-if="orders">
      <UiEmptyState
        v-if="!orders.length"
        title="Nenhum pedido encontrado"
        description="Confira o número digitado."
      />
      <ul v-else class="list">
        <li v-for="o in orders" :key="o.id">
          <RouterLink :to="orderTrackingPath(slug, o.id)">
            <strong>Pedido #{{ o.number }}</strong>
            <span>{{ formatDateTime(o.createdAt) }}</span>
            <span>{{ formatBRL(o.totals.totalCents) }}</span>
            <UiBadge
              :tone="
                o.status === 'cancelled'
                  ? 'danger'
                  : o.status === 'delivered'
                    ? 'success'
                    : 'primary'
              "
            >
              {{ statusLabel(o, o.status) }}
            </UiBadge>
          </RouterLink>
        </li>
      </ul>
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { UiBadge, UiButton, UiEmptyState, UiField } from '@/components/ui'
import type { Order } from '@/domain'
import { services } from '@/services/container'
import { useTenantStore } from '@/stores/tenant'
import { errorMessage } from '@/utils/errors'
import { formatBRL, formatDateTime } from '@/utils/format'
import { isValidPhone } from '@/utils/validation'
import { orderTrackingPath, samePhone, statusLabel } from './domain'

const route = useRoute()
const tenantStore = useTenantStore()
const slug = computed(() => String(route.params.slug))
const phone = ref('')
const orders = ref<Order[] | null>(null)
const loading = ref(false)
const err = ref('')

async function search() {
  err.value = ''
  if (!isValidPhone(phone.value)) {
    err.value = 'Informe um telefone válido com DDD.'
    return
  }
  loading.value = true
  try {
    const tenant = await tenantStore.loadBySlug(slug.value)
    if (!tenant) throw new Error('Loja não encontrada.')
    // Mock: filtra por telefone normalizado. Backend real: GET /tenants/:t/orders?phone= com OTP.
    const all = await services.orders.list(tenant.id)
    orders.value = all.filter((o) => samePhone(o.customer.phone, phone.value))
  } catch (e) {
    err.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.wrap {
  max-width: 40rem;
  margin: 0 auto;
  padding: 1rem;
}
h1 {
  font-family: var(--font-heading);
}
.search {
  display: flex;
  gap: 0.5rem;
  align-items: flex-end;
}
.search :deep(.uiField) {
  flex: 1;
}
.note {
  color: var(--muted-foreground);
  font-size: 0.8125rem;
}
.list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.list a {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: space-between;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.75rem 1rem;
  background: var(--card);
  color: inherit;
  text-decoration: none;
}
.list a:focus-visible {
  outline: 2px solid var(--ring);
}
</style>
