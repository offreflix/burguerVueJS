<template>
  <a href="#conteudo" class="skipLink" @click.prevent="focusMain">Pular para o conteúdo</a>
  <ErrorBoundary>
    <component :is="layout">
      <router-view />
    </component>
  </ErrorBoundary>
  <ConsentBanner />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { layouts } from './layouts'
import ErrorBoundary from './features/launch/components/ErrorBoundary.vue'
import { useAuthAccountStore } from './features/auth/stores/authAccount'
import ConsentBanner from './features/launch/components/ConsentBanner.vue'

const route = useRoute()
useAuthAccountStore().startExpiryWatch()
const layout = computed(() => layouts[route.meta.layout ?? 'default'] ?? layouts.default)

function focusMain() {
  document.getElementById('conteudo')?.focus()
}
</script>

<style>
.skipLink {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
  z-index: 100;
  padding: 0.5rem 1rem;
  border-radius: 9999px;
  background: var(--primary);
  color: var(--primary-foreground);
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  transform: translateY(-200%);
}

.skipLink:focus {
  transform: translateY(0);
}

#conteudo {
  display: flex;
  flex-direction: column;
  flex: 1;
}

#conteudo:focus {
  outline: none;
}
</style>
