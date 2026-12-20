<template>
  <dl class="totals">
    <div>
      <dt>Subtotal</dt>
      <dd>{{ formatBRL(totals.subtotalCents) }}</dd>
    </div>
    <div v-if="totals.deliveryFeeCents">
      <dt>Entrega</dt>
      <dd>{{ formatBRL(totals.deliveryFeeCents) }}</dd>
    </div>
    <div v-if="totals.discountCents" class="disc">
      <dt>Desconto</dt>
      <dd>− {{ formatBRL(totals.discountCents) }}</dd>
    </div>
    <div class="grand">
      <dt>Total</dt>
      <dd>{{ formatBRL(totals.totalCents) }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import type { OrderTotals } from '@/domain'
import { formatBRL } from '@/utils/format'

defineProps<{ totals: OrderTotals }>()
</script>

<style scoped>
.totals {
  display: grid;
  gap: 0.375rem;
}
.totals div {
  display: flex;
  justify-content: space-between;
}
.disc {
  color: var(--success);
}
.grand {
  font-size: 1.125rem;
  font-weight: 700;
  padding-top: 0.5rem;
  border-top: 1px solid var(--border);
}
</style>
