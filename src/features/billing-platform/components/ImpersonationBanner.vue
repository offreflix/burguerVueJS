<template>
  <div v-if="active" class="imp" role="status">
    <span>Modo suporte: você está vendo a loja como o dono (simulado).</span>
    <UiButton size="sm" variant="secondary" @click="exit">Sair do modo suporte</UiButton>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { UiButton } from '@/components/ui'
import { useImpersonation } from '../composables'

/** Faixa para o layout admin exibir enquanto a impersonação estiver ativa. */
const { active, stop } = useImpersonation()
const router = useRouter()
function exit() {
  stop()
  void router.push('/platform/stores')
}
</script>

<style scoped>
.imp {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 1rem;
  background: var(--warning);
  color: var(--background);
  font-size: 0.875rem;
}
</style>
