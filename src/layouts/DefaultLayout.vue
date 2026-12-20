<template>
  <AppNavbar :alt="APP_NAME" />
  <main id="conteudo" tabindex="-1">
    <slot />
  </main>
  <AppFooter />
</template>

<script setup lang="ts">
import AppNavbar from '@/components/AppNavbar.vue'
import AppFooter from '@/components/AppFooter.vue'
import { APP_NAME } from '@/config'
</script>
