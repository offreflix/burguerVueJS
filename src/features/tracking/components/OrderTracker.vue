<template>
  <div class="tracker">
    <UiSpinner v-if="loading && !order" label="Carregando pedido" />
    <UiEmptyState
      v-else-if="!order"
      title="Pedido não encontrado"
      description="Confira o link ou procure o pedido pelo seu telefone."
    >
      <UiButton :to="`/${slug}/meus-pedidos`">Meus pedidos</UiButton>
      <UiButton variant="ghost" :to="`/${slug}`">Voltar ao cardápio</UiButton>
    </UiEmptyState>
    <template v-else>
      <header class="head">
        <h1>Pedido #{{ order.number }}</h1>
        <UiBadge :tone="tone">{{ statusLabel(order, order.status) }}</UiBadge>
      </header>
      <p v-if="eta" class="eta" aria-live="polite">
        Previsão: <strong>{{ formatTime(eta) }}</strong>
        <template v-if="order.delivery.type === 'pickup'"> (retirada na loja)</template>
      </p>
      <p class="sr" role="status" aria-live="polite">
        Status atual: {{ statusLabel(order, order.status) }}
      </p>

      <section class="card" aria-label="Andamento">
        <OrderTimeline :order="order" />
      </section>

      <section class="card" aria-labelledby="items-h">
        <h2 id="items-h">Itens</h2>
        <ul class="items">
          <li v-for="(it, i) in order.items" :key="i">
            <span>
              {{ it.quantity }}× {{ it.name }}
              <small v-if="it.options.length">{{ it.options.map((o) => o.name).join(', ') }}</small>
              <small v-if="it.notes">Obs.: {{ it.notes }}</small>
            </span>
            <span>{{ formatBRL(it.unitPriceCents * it.quantity) }}</span>
          </li>
        </ul>
        <dl class="totals">
          <div>
            <dt>Subtotal</dt>
            <dd>{{ formatBRL(order.totals.subtotalCents) }}</dd>
          </div>
          <div>
            <dt>Entrega</dt>
            <dd>{{ formatBRL(order.totals.deliveryFeeCents) }}</dd>
          </div>
          <div v-if="order.totals.discountCents">
            <dt>Desconto</dt>
            <dd>−{{ formatBRL(order.totals.discountCents) }}</dd>
          </div>
          <div class="total">
            <dt>Total</dt>
            <dd>{{ formatBRL(order.totals.totalCents) }}</dd>
          </div>
        </dl>
      </section>

      <section class="card" aria-labelledby="info-h">
        <h2 id="info-h">Pagamento e entrega</h2>
        <p>
          Pagamento: {{ METHOD[order.payment.method] }} ·
          <UiBadge :tone="order.payment.status === 'paid' ? 'success' : 'warning'">
            {{ PAY[order.payment.status] }}
          </UiBadge>
        </p>
        <p v-if="order.delivery.type === 'delivery' && order.delivery.address">
          Entrega em {{ order.delivery.address.street }}, {{ order.delivery.address.number }} —
          {{ order.delivery.address.neighborhood }}, {{ order.delivery.address.city }}/{{
            order.delivery.address.state
          }}
        </p>
        <p v-else>Retirada na loja</p>
      </section>

      <div class="actions">
        <UiButton variant="secondary" @click="share">{{
          copied ? 'Link copiado!' : 'Compartilhar link'
        }}</UiButton>
        <UiButton v-if="canCancel" variant="destructive" @click="confirming = true"
          >Cancelar pedido</UiButton
        >
        <UiButton variant="ghost" :to="`/${slug}/meus-pedidos`">Meus pedidos</UiButton>
      </div>
      <p v-if="error" role="alert" class="err">{{ error }}</p>

      <RatingForm v-if="canRate(order)" :tenant-id="tenantId" :order-id="order.id" />

      <UiModal v-model="confirming" title="Cancelar pedido?">
        <p>Esta ação não pode ser desfeita.</p>
        <template #footer>
          <UiButton variant="ghost" @click="confirming = false">Voltar</UiButton>
          <UiButton variant="destructive" :loading="cancelling" @click="cancel"
            >Cancelar pedido</UiButton
          >
        </template>
      </UiModal>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { UiBadge, UiButton, UiEmptyState, UiModal, UiSpinner } from '@/components/ui'
import { useRealtime } from '@/composables/useRealtime'
import type { OrderEvent } from '@/domain'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { formatBRL, formatTime } from '@/utils/format'
import { ensureBridge } from '../bridge'
import { canCustomerCancel, canRate, estimateEta, orderTrackingPath, statusLabel } from '../domain'
import OrderTimeline from './OrderTimeline.vue'
import RatingForm from './RatingForm.vue'

const props = defineProps<{ tenantId: string; slug: string; storeName: string; orderId: string }>()

const METHOD = { pix: 'Pix', card: 'Cartão', cash: 'Dinheiro' } as const
const PAY = {
  pending: 'Pendente',
  paid: 'Pago',
  failed: 'Falhou',
  expired: 'Expirado',
  refunded: 'Estornado',
} as const

const { data: order, loading } = useRealtime(
  async () => (await services.orders.get(props.tenantId, props.orderId)) ?? null,
  (cb) =>
    services.orders.subscribe(props.tenantId, (e: OrderEvent) => {
      if (e.order.id === props.orderId) cb(e)
    }),
)

const stopBridge = ensureBridge({
  tenantId: props.tenantId,
  slug: props.slug,
  storeName: props.storeName,
  origin: typeof location !== 'undefined' ? location.origin : '',
})
onBeforeUnmount(stopBridge)

const eta = computed(() => (order.value ? estimateEta(order.value) : null))
const canCancel = computed(() => !!order.value && canCustomerCancel(order.value))
const confirming = ref(false)
const cancelling = ref(false)
const error = ref('')
const copied = ref(false)

async function cancel() {
  cancelling.value = true
  error.value = ''
  try {
    await services.orders.cancel(props.tenantId, props.orderId, 'Cancelado pelo cliente')
    confirming.value = false
  } catch (e) {
    error.value = errorMessage(e)
    confirming.value = false
  } finally {
    cancelling.value = false
  }
}

async function share() {
  const url = location.origin + orderTrackingPath(props.slug, props.orderId)
  try {
    if (navigator.share) await navigator.share({ title: `Pedido #${order.value?.number}`, url })
    else {
      await navigator.clipboard.writeText(url)
      copied.value = true
      setTimeout(() => (copied.value = false), 2000)
    }
  } catch {
    /* usuário cancelou */
  }
}

const tone = computed(() =>
  order.value?.status === 'cancelled'
    ? 'danger'
    : order.value?.status === 'delivered'
      ? 'success'
      : 'primary',
)
</script>

<style scoped>
.tracker {
  max-width: 40rem;
  margin: 0 auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
h1,
h2 {
  font-family: var(--font-heading);
  margin: 0 0 0.5rem;
}
h1 {
  font-size: 1.5rem;
  margin: 0;
}
h2 {
  font-size: 1.0625rem;
}
.card {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1rem;
  background: var(--card);
}
.eta {
  margin: 0;
}
.items {
  list-style: none;
  padding: 0;
  margin: 0 0 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.items li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}
small {
  display: block;
  color: var(--muted-foreground);
}
.totals {
  margin: 0;
  border-top: 1px solid var(--border);
  padding-top: 0.5rem;
}
.totals div {
  display: flex;
  justify-content: space-between;
}
.totals dt,
.totals dd {
  margin: 0;
}
.total {
  font-weight: 700;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.err {
  color: var(--destructive);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
