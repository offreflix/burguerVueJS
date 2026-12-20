<template>
  <section class="status">
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
    <div class="actions">
      <UiButton v-if="retry" @click="reload">Tentar novamente</UiButton>
      <UiButton variant="secondary" to="/inicio">Ir para o início</UiButton>
    </div>
  </section>
</template>

<script setup lang="ts">
import { UiButton } from '@/components/ui'
import { useHead } from '../composables/useHead'

const props = defineProps<{ title: string; description: string; retry?: boolean }>()
useHead(() => ({ title: props.title, noindex: true }))
function reload() {
  window.location.reload()
}
</script>

<style scoped>
.status {
  max-width: 36rem;
  margin: 4rem auto;
  padding: 0 1rem;
  text-align: center;
}
.actions {
  display: flex;
  gap: 0.5rem;
  justify-content: center;
  margin-top: 1rem;
}
</style>
