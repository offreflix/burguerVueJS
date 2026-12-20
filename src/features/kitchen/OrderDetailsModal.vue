<template>
  <UiModal
    :model-value="!!order"
    :title="order ? `Pedido #${order.number}` : ''"
    @update:model-value="onToggle"
  >
    <div v-if="order" class="details">
      <p>
        <UiBadge :tone="statusTone(order.status)">{{ statusLabel(order.status) }}</UiBadge>
        <span class="muted"> · criado às {{ formatTime(order.createdAt) }}</span>
      </p>

      <section aria-labelledby="d-cli">
        <h3 id="d-cli">Cliente</h3>
        <p>{{ order.customer.name }} · {{ order.customer.phone }}</p>
        <p v-if="order.customer.email" class="muted">{{ order.customer.email }}</p>
      </section>

      <section aria-labelledby="d-ent">
        <h3 id="d-ent">
          {{ order.delivery.type === 'delivery' ? 'Entrega' : 'Retirada no balcão' }}
        </h3>
        <p v-if="order.delivery.address">
          {{ order.delivery.address.street }}, {{ order.delivery.address.number }}
          <span v-if="order.delivery.address.complement"
            >({{ order.delivery.address.complement }})</span
          ><br />
          {{ order.delivery.address.neighborhood }} · {{ order.delivery.address.city }}/{{
            order.delivery.address.state
          }}
          · CEP {{ order.delivery.address.zip }}
        </p>
      </section>

      <section aria-labelledby="d-it">
        <h3 id="d-it">Itens</h3>
        <ul class="list">
          <li v-for="(item, i) in order.items" :key="i">
            <strong>{{ item.quantity }}× {{ item.name }}</strong>
            <span class="r">{{ formatBRL(item.unitPriceCents * item.quantity) }}</span>
            <span v-for="o in item.options" :key="o.optionId" class="muted block"
              >+ {{ o.name }}</span
            >
            <span v-if="item.notes" class="warn block">Obs: {{ item.notes }}</span>
          </li>
        </ul>
        <p v-if="order.notes" class="warn">Obs do pedido: {{ order.notes }}</p>
      </section>

      <section aria-labelledby="d-pg">
        <h3 id="d-pg">Pagamento</h3>
        <p>
          {{ PAYMENT_LABEL[order.payment.method] ?? order.payment.method }}
          <span v-if="order.payment.changeForCents"
            >· troco para {{ formatBRL(order.payment.changeForCents) }}</span
          >
        </p>
        <p class="muted">
          Subtotal {{ formatBRL(order.totals.subtotalCents) }} · Entrega
          {{ formatBRL(order.totals.deliveryFeeCents) }}
          <template v-if="order.totals.discountCents">
            · Desconto -{{ formatBRL(order.totals.discountCents) }}</template
          >
        </p>
        <p>
          <strong>Total {{ formatBRL(order.totals.totalCents) }}</strong>
        </p>
      </section>

      <section aria-labelledby="d-hi">
        <h3 id="d-hi">Histórico</h3>
        <ol class="history">
          <li v-for="(h, i) in order.history" :key="i">
            {{ formatTime(h.at) }} — {{ statusLabel(h.status) }}
            <span v-if="h.by && h.by !== 'system'" class="muted"> ({{ h.by }})</span>
            <span v-if="h.note" class="muted block">Motivo: {{ h.note }}</span>
          </li>
        </ol>
      </section>

      <form v-if="cancellable" class="cancel" @submit.prevent="submitCancel">
        <UiField label="Motivo do cancelamento" required :error="reasonError">
          <template #default="{ id, describedBy, invalid }">
            <textarea
              :id="id"
              v-model="reason"
              class="control"
              rows="2"
              :aria-invalid="invalid || undefined"
              :aria-describedby="describedBy"
            />
          </template>
        </UiField>
        <UiButton type="submit" variant="destructive" size="sm" :loading="busy"
          >Cancelar pedido</UiButton
        >
      </form>
    </div>
    <template #footer>
      <UiButton variant="secondary" @click="order && emit('print', order)"
        >Imprimir comanda</UiButton
      >
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Order } from '@/domain'
import { canTransition } from '@/domain'
import { UiBadge, UiButton, UiField, UiModal } from '@/components/ui'
import { formatBRL, formatTime } from '@/utils/format'
import { PAYMENT_LABEL, statusLabel, statusTone } from './kitchenLogic'

const props = defineProps<{ order: Order | null; busy?: boolean }>()
const emit = defineEmits<{
  close: []
  print: [order: Order]
  cancel: [order: Order, reason: string]
}>()

const reason = ref('')
const reasonError = ref<string | undefined>()
const cancellable = computed(() => !!props.order && canTransition(props.order.status, 'cancelled'))

watch(
  () => props.order?.id,
  () => {
    reason.value = ''
    reasonError.value = undefined
  },
)

function onToggle(open: boolean) {
  if (!open) emit('close')
}

function submitCancel() {
  if (!props.order) return
  if (!reason.value.trim()) {
    reasonError.value = 'Informe o motivo do cancelamento.'
    return
  }
  reasonError.value = undefined
  emit('cancel', props.order, reason.value.trim())
}
</script>

<style scoped>
.details {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
h3 {
  font-size: 0.8125rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted-foreground);
  margin-bottom: 0.25rem;
}
.muted {
  color: var(--muted-foreground);
}
.warn {
  color: var(--warning);
}
.block {
  display: block;
}
.r {
  float: right;
}
.list,
.history {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.cancel {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: flex-start;
  border-top: 1px solid var(--border);
  padding-top: 1rem;
}
</style>
