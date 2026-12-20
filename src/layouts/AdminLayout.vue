<template>
  <AppSidebarShell
    :items="items"
    :user="session.user"
    area-label="Painel da loja"
    root-path="/admin"
  >
    <slot />
  </AppSidebarShell>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppSidebarShell from '@/components/AppSidebarShell.vue'
import { getNav } from '@/features/registry'
import { useSessionStore } from '@/stores/session'

// A proteção por papel é feita pelo guard do router (meta.roles / padrão do layout 'admin').
const session = useSessionStore()
const items = computed(() => getNav('admin', session.role))
</script>
