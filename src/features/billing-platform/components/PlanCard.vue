<template>
  <article
    class="plan"
    :class="{ highlighted: plan.highlighted, current }"
    :aria-labelledby="titleId"
  >
    <header>
      <p v-if="plan.highlighted" class="tag">Mais popular</p>
      <h3 :id="titleId">{{ plan.name }}</h3>
      <p class="desc">{{ plan.description }}</p>
    </header>
    <p class="price">
      <span class="amount">{{ price === 0 ? 'Grátis' : formatBRL(price) }}</span>
      <span v-if="price > 0" class="per">/mês</span>
    </p>
    <p v-if="interval === 'year' && plan.priceCents > 0" class="billed">
      {{ formatBRL(cyclePriceCents(plan, 'year')) }} cobrados por ano · economize
      {{ formatBRL(annualSavingsCents(plan)) }}
    </p>
    <p v-else class="billed">&nbsp;</p>
    <ul class="bp-list">
      <li>{{ limitText(plan.limits.ordersPerMonth) }} pedidos/mês</li>
      <li>{{ limitText(plan.limits.products) }} produtos</li>
      <li>{{ limitText(plan.limits.staff) }} usuários</li>
      <li v-for="f in extraFeatures" :key="f">{{ f }}</li>
    </ul>
    <div class="cta"><slot /></div>
  </article>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import type { BillingInterval, Plan } from '@/domain'
import { formatBRL } from '@/utils/format'
import {
  annualSavingsCents,
  cyclePriceCents,
  limitText,
  monthlyEquivalentCents,
} from '../lib/plans'

const props = defineProps<{ plan: Plan; interval: BillingInterval; current?: boolean }>()
const titleId = useId()
const price = computed(() => monthlyEquivalentCents(props.plan, props.interval))
// Evita repetir os limites já listados acima.
const extraFeatures = computed(() =>
  props.plan.features.filter((f) => !/pedidos|produtos|usuário|Até \d+/i.test(f)),
)
</script>

<style scoped>
.plan {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
}
.plan.highlighted {
  border-color: var(--primary);
  box-shadow: 0 0 0 1px var(--primary);
}
.plan.current {
  background: color-mix(in oklch, var(--primary) 6%, var(--card));
}
h3 {
  font-family: var(--font-heading);
  font-size: 1.25rem;
  margin: 0;
}
.tag {
  display: inline-block;
  margin: 0 0 0.25rem;
  font-size: 0.75rem;
  color: var(--primary);
  font-weight: 600;
  text-transform: uppercase;
}
.desc,
.billed {
  margin: 0;
  color: var(--muted-foreground);
  font-size: 0.875rem;
}
.price {
  margin: 0;
  display: flex;
  align-items: baseline;
  gap: 0.25rem;
}
.amount {
  font-family: var(--font-heading);
  font-size: 2rem;
  font-weight: 700;
}
.per {
  color: var(--muted-foreground);
}
.cta {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
</style>
