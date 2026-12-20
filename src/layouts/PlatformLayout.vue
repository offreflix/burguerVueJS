<template>
  <AppSidebarShell
    :items="items"
    :user="session.user"
    area-label="Plataforma"
    root-path="/platform"
  >
    <slot />
  </AppSidebarShell>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppSidebarShell from '@/components/AppSidebarShell.vue'
import { getNav } from '@/features/registry'
import { useSessionStore } from '@/stores/session'

const session = useSessionStore()
const items = computed(() => getNav('platform', session.role))
</script>
