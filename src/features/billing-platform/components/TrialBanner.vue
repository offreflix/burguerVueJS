<template>
  <div v-if="days !== null" class="trial" :class="{ urgent: days <= 3 }" role="status">
    <p>
      <strong>Período de teste:</strong>
      <template v-if="days > 0">
        {{ days }} {{ days === 1 ? 'dia restante' : 'dias restantes' }}.</template
      >
      <template v-else> encerrado. Escolha um plano para continuar com os recursos pagos.</template>
    </p>
    <UiButton v-if="!hideAction" to="/admin/billing" size="sm">Escolher plano</UiButton>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Subscription } from '@/domain'
import { UiButton } from '@/components/ui'
import { trialDaysLeft } from '../lib/plans'

/** Banner de trial; pode ser usado em qualquer layout do admin. */
const props = defineProps<{ subscription: Subscription | null; hideAction?: boolean }>()
const days = computed(() => trialDaysLeft(props.subscription))
</script>

<style scoped>
.trial {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius);
  border: 1px solid var(--primary);
  background: color-mix(in oklch, var(--primary) 10%, transparent);
}
.trial.urgent {
  border-color: var(--destructive);
  background: color-mix(in oklch, var(--destructive) 10%, transparent);
}
p {
  margin: 0;
  font-size: 0.875rem;
}
</style>
