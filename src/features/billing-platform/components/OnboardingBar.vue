<template>
  <div v-if="progress && !progress.complete" class="bar">
    <div class="info">
      <strong>Configuração da loja: {{ progress.done }}/{{ progress.total }}</strong>
      <div
        class="track"
        role="progressbar"
        aria-label="Progresso da configuração da loja"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="progress.percent"
      >
        <div class="fill" :style="{ width: `${progress.percent}%` }" />
      </div>
    </div>
    <UiButton to="/admin/onboarding" size="sm" variant="secondary">
      {{ progress.next ? `Próximo: ${progress.next.title}` : 'Continuar' }}
    </UiButton>
  </div>
</template>

<script setup lang="ts">
import { UiButton } from '@/components/ui'
import { useOnboarding } from '../useOnboarding'

/** Barra de progresso do onboarding; exibida no admin enquanto o checklist não termina. */
const { progress } = useOnboarding()
</script>

<style scoped>
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
}
.info {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 12rem;
  flex: 1;
  font-size: 0.875rem;
}
.track {
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--muted);
  overflow: hidden;
}
.fill {
  height: 100%;
  background: var(--success);
  transition: width 0.3s;
}
@media (prefers-reduced-motion: reduce) {
  .fill {
    transition: none;
  }
}
</style>
