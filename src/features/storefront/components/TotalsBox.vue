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
    <div v-for="p in promotions" :key="p.promotionId" class="disc" data-testid="promo-line">
      <dt>Promoção: {{ p.name }}</dt>
      <dd>− {{ formatBRL(p.discountCents) }}</dd>
    </div>
    <div v-if="otherDiscountCents > 0" class="disc">
      <dt>{{ promotions?.length ? 'Cupom' : 'Desconto' }}</dt>
      <dd>− {{ formatBRL(otherDiscountCents) }}</dd>
    </div>
    <div class="grand">
      <dt>Total</dt>
      <dd>{{ formatBRL(totals.totalCents) }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { OrderPromotion, OrderTotals } from '@/domain'
import { formatBRL } from '@/utils/format'

const props = defineProps<{ totals: OrderTotals; promotions?: OrderPromotion[] }>()
/** Desconto que não é de promoção automática (cupom). */
const otherDiscountCents = computed(
  () =>
    props.totals.discountCents - (props.promotions ?? []).reduce((s, p) => s + p.discountCents, 0),
)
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
