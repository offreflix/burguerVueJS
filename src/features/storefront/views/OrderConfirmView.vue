<template>
  <div class="page">
    <UiSpinner v-if="loading" />
    <UiEmptyState v-else-if="!order" title="Pedido não encontrado">
      <UiButton :to="`/${slug}`">Voltar à loja</UiButton>
    </UiEmptyState>
    <template v-else>
      <h1>Pedido #{{ order.number }} recebido</h1>
      <p>
        <UiBadge tone="primary">{{ ORDER_STATUS_LABEL[order.status] }}</UiBadge>
      </p>
      <CartLines :items="lines" :editable="false" />
      <TotalsBox :totals="order.totals" />
      <p class="muted">
        Pagamento: {{ methodLabel[order.payment.method] }} ·
        {{ order.delivery.type === 'delivery' ? 'Entrega' : 'Retirada' }}
      </p>
      <UiButton :to="`/${slug}`">Voltar ao cardápio</UiButton>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { UiBadge, UiButton, UiEmptyState, UiSpinner } from '@/components/ui'
import type { Order, PaymentMethod } from '@/domain'
import { ORDER_STATUS_LABEL } from '@/domain'
import { services } from '@/services/container'
import CartLines from '../components/CartLines.vue'
import TotalsBox from '../components/TotalsBox.vue'
import { useStoreContext } from '../lib/useStoreContext'

const route = useRoute()
const { slug, tenant } = useStoreContext()
const order = ref<Order | null>(null)
const loading = ref(true)
const methodLabel: Record<PaymentMethod, string> = { pix: 'Pix', card: 'Cartão', cash: 'Dinheiro' }
const lines = computed(() => (order.value?.items ?? []).map((i, n) => ({ ...i, id: String(n) })))

watch(
  tenant,
  async (t) => {
    if (!t) return
    order.value = await services.orders.get(t.id, String(route.params.id))
    loading.value = false
  },
  { immediate: true },
)
</script>

<style scoped>
.page {
  max-width: 40rem;
  width: 100%;
  margin: 0 auto;
  padding: 1.5rem 1rem 4rem;
  display: grid;
  gap: 1rem;
  align-content: start;
}
.muted {
  color: var(--muted-foreground);
}
</style>
