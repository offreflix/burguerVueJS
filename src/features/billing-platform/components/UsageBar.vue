<template>
  <div class="usage">
    <div class="head">
      <span :id="labelId" class="name">{{ item.label }}</span>
      <span class="val">{{ item.used.toLocaleString('pt-BR') }} / {{ limitText(item.limit) }}</span>
    </div>
    <div
      v-if="item.limit !== null"
      class="track"
      role="progressbar"
      :aria-labelledby="labelId"
      aria-valuemin="0"
      :aria-valuemax="item.limit"
      :aria-valuenow="Math.min(item.used, item.limit)"
      :aria-valuetext="`${item.used} de ${item.limit}`"
    >
      <div class="fill" :class="item.state" :style="{ width: `${item.percent}%` }" />
    </div>
    <p v-else class="unlimited">Ilimitado no seu plano</p>
    <p v-if="item.state === 'full'" class="alert" role="status">
      Limite atingido — faça upgrade para continuar.
    </p>
    <p v-else-if="item.state === 'warning'" class="alert warn" role="status">
      Você está perto do limite.
    </p>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { limitText, type UsageItem } from '../lib/plans'

defineProps<{ item: UsageItem }>()
const labelId = useId()
</script>

<style scoped>
.usage {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}
.head {
  display: flex;
  justify-content: space-between;
  font-size: 0.875rem;
}
.name {
  font-weight: 500;
}
.val {
  color: var(--muted-foreground);
  font-variant-numeric: tabular-nums;
}
.track {
  height: 0.625rem;
  border-radius: 9999px;
  background: var(--muted);
  overflow: hidden;
}
.fill {
  height: 100%;
  background: var(--primary);
  border-radius: inherit;
  transition: width 0.3s;
}
.fill.warning {
  background: var(--warning);
}
.fill.full {
  background: var(--destructive);
}
.unlimited,
.alert {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.alert {
  color: var(--destructive);
}
.alert.warn {
  color: var(--warning);
}
@media (prefers-reduced-motion: reduce) {
  .fill {
    transition: none;
  }
}
</style>
