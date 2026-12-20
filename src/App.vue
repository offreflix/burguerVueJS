<template>
  <a href="#conteudo" class="skipLink" @click.prevent="focusMain">Pular para o conteúdo</a>
  <AppNavbar :alt="APP_NAME" />
  <main id="conteudo" tabindex="-1">
    <router-view />
  </main>
  <AppFooter />
</template>

<script setup lang="ts">
import AppNavbar from './components/AppNavbar.vue'
import AppFooter from './components/AppFooter.vue'
import { APP_NAME } from './config'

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
