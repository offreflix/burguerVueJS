<template>
  <ol class="timeline" aria-label="Andamento do pedido">
    <li
      v-for="s in steps"
      :key="s.status"
      class="step"
      :class="[s.state, { cancelled: s.status === 'cancelled' }]"
      :aria-current="s.state === 'current' ? 'step' : undefined"
    >
      <span class="dot" aria-hidden="true">{{ s.state === 'done' ? '✓' : '' }}</span>
      <span class="txt">
        <strong>{{ s.label }}</strong>
        <small v-if="s.at">{{ formatTime(s.at) }}</small>
        <span class="sr">{{ stateText(s.state) }}</span>
      </span>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Order } from '@/domain'
import { formatTime } from '@/utils/format'
import { buildTimeline, type StepState } from '../domain'

const props = defineProps<{ order: Order }>()
const steps = computed(() => buildTimeline(props.order))
const stateText = (s: StepState) =>
  s === 'done' ? ', concluído' : s === 'current' ? ', etapa atual' : ', próxima etapa'
</script>

<style scoped>
.timeline {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
}
.step {
  display: flex;
  gap: 0.75rem;
  position: relative;
  padding-bottom: 1rem;
}
.step:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 0.6875rem;
  top: 1.5rem;
  bottom: 0;
  width: 2px;
  background: var(--border);
}
.step.done:not(:last-child)::after {
  background: var(--success);
}
.dot {
  flex: none;
  width: 1.375rem;
  height: 1.375rem;
  border-radius: 9999px;
  border: 2px solid var(--border);
  display: grid;
  place-items: center;
  font-size: 0.75rem;
  background: var(--background);
}
.done .dot {
  background: var(--success);
  border-color: var(--success);
  color: var(--background);
}
.current .dot {
  border-color: var(--primary);
  background: var(--primary);
  box-shadow: 0 0 0 4px color-mix(in oklch, var(--primary) 25%, transparent);
}
.cancelled .dot {
  border-color: var(--destructive);
  background: var(--destructive);
}
.upcoming {
  color: var(--muted-foreground);
}
.txt {
  display: flex;
  flex-direction: column;
}
small {
  color: var(--muted-foreground);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
@media (prefers-reduced-motion: no-preference) {
  .current .dot {
    animation: pulse 2s ease-in-out infinite;
  }
}
@keyframes pulse {
  50% {
    box-shadow: 0 0 0 7px color-mix(in oklch, var(--primary) 10%, transparent);
  }
}
</style>
