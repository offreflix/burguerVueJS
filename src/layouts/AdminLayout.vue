<template>
  <AppSidebarShell
    :items="items"
    :user="session.user"
    area-label="Painel da loja"
    root-path="/admin"
  >
    <ImpersonationBanner />
    <OnboardingBar />
    <div v-if="tenantId" class="bell"><NotificationBell :tenant-id="tenantId" /></div>
    <slot />
  </AppSidebarShell>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppSidebarShell from '@/components/AppSidebarShell.vue'
import { getNav } from '@/features/registry'
import { useSessionStore } from '@/stores/session'
import ImpersonationBanner from '@/features/billing-platform/components/ImpersonationBanner.vue'
import OnboardingBar from '@/features/billing-platform/components/OnboardingBar.vue'
import NotificationBell from '@/features/tracking/components/NotificationBell.vue'
import { useEffectiveTenantId } from '@/features/billing-platform/public'

// A proteção por papel é feita pelo guard do router (meta.roles / padrão do layout 'admin').
const session = useSessionStore()
const tenantId = useEffectiveTenantId()
const items = computed(() => getNav('admin', session.role))
</script>

<style scoped>
.bell {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 0.5rem;
}
</style>
