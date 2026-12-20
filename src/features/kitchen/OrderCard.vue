<template>
  <article
    class="orderCard"
    :class="{ late, finished }"
    :aria-label="`Pedido ${order.number}, ${statusText}${late ? ', atrasado' : ''}`"
  >
    <header class="top">
      <button
        type="button"
        class="num"
        :aria-label="`Ver detalhes do pedido ${order.number}`"
        @click="emit('open', order)"
      >
        #{{ order.number }}
      </button>
      <UiBadge :tone="order.delivery.type === 'delivery' ? 'primary' : 'neutral'">
        {{ order.delivery.type === 'delivery' ? 'Entrega' : 'Retirada' }}
      </UiBadge>
      <span v-if="!finished" class="timer" :class="{ lateText: late }">
        <span aria-hidden="true">⏱ </span>{{ elapsedText
        }}<span v-if="late" class="sr-only"> (atrasado)</span>
      </span>
    </header>
    <p class="customer">{{ order.customer.name }}</p>
    <ul class="items">
      <li v-for="(item, i) in order.items" :key="i">
        <strong>{{ item.quantity }}×</strong> {{ item.name }}
        <span v-if="item.options.length" class="opts">{{
          item.options.map((o) => o.name).join(', ')
        }}</span>
        <span v-if="item.notes" class="note">Obs: {{ item.notes }}</span>
      </li>
    </ul>
    <p v-if="order.notes" class="note">Obs do pedido: {{ order.notes }}</p>
    <footer class="foot">
      <span class="total">{{ formatBRL(order.totals.totalCents) }}</span>
      <div class="actions">
        <UiButton variant="ghost" size="sm" @click="emit('print', order)">Imprimir</UiButton>
        <UiButton
          v-if="next"
          size="sm"
          :loading="busy"
          :disabled="busy"
          @click="emit('advance', order, next)"
        >
          {{ ADVANCE_LABEL[next] ?? statusLabel(next) }}
        </UiButton>
      </div>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Order, OrderStatus } from '@/domain'
import { canTransition } from '@/domain'
import { UiBadge, UiButton } from '@/components/ui'
import { formatBRL } from '@/utils/format'
import {
  ADVANCE_LABEL,
  elapsedMinutes,
  formatElapsed,
  isLate,
  nextStatus,
  statusLabel,
} from './kitchenLogic'

const props = defineProps<{ order: Order; now: number; busy?: boolean }>()
const emit = defineEmits<{
  open: [order: Order]
  print: [order: Order]
  advance: [order: Order, to: OrderStatus]
}>()

const statusText = computed(() => statusLabel(props.order.status))
const finished = computed(
  () => props.order.status === 'delivered' || props.order.status === 'cancelled',
)
const late = computed(() => isLate(props.order, props.now))
const elapsedText = computed(() => formatElapsed(elapsedMinutes(props.order, props.now)))
const next = computed(() => {
  const n = nextStatus(props.order)
  return n && canTransition(props.order.status, n) ? n : null
})
</script>

<style scoped>
.orderCard {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
}
.orderCard.late {
  border-color: var(--destructive);
  box-shadow: 0 0 0 1px var(--destructive);
}
.orderCard.finished {
  opacity: 0.8;
}
.top {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.num {
  font-family: var(--font-heading);
  font-size: 1.125rem;
  font-weight: 700;
  background: none;
  border: 0;
  padding: 0;
  color: var(--foreground);
  cursor: pointer;
  text-decoration: underline;
}
.num:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
.timer {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.lateText {
  color: var(--destructive);
  font-weight: 700;
}
.customer {
  font-weight: 500;
}
.items {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.9375rem;
}
.opts,
.note {
  display: block;
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.note {
  color: var(--warning);
}
.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.total {
  font-weight: 600;
}
.actions {
  display: flex;
  gap: 0.25rem;
  flex-wrap: wrap;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
</style>
