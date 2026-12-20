<template>
  <slot v-if="!error" />
  <section v-else class="err" role="alert">
    <h1>Algo deu errado</h1>
    <p>Já registramos o problema. Tente recarregar a página ou voltar ao início.</p>
    <div class="actions">
      <UiButton @click="reset">Tentar novamente</UiButton>
      <UiButton variant="secondary" to="/inicio" @click="reset">Ir para o início</UiButton>
    </div>
    <p v-if="isDev" class="detail">{{ String(error) }}</p>
  </section>
</template>

<script setup lang="ts">
import { onErrorCaptured, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { UiButton } from '@/components/ui'
import { services } from '@/services/container'

const error = ref<unknown>(null)
const isDev = import.meta.env.DEV
const route = useRoute()

onErrorCaptured((err, _inst, info) => {
  error.value = err
  services.errors.captureException(err, { source: 'ErrorBoundary', info })
  return false // não propaga: a tela amigável substitui o conteúdo quebrado
})

function reset() {
  error.value = null
}

// Navegar para outra rota limpa o estado de erro.
watch(() => route.fullPath, reset)
</script>

<style scoped>
.err {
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
.detail {
  margin-top: 1rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--muted-foreground);
}
</style>
