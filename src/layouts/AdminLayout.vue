<template>
  <AppSidebarShell
    :items="items"
    :user="session.user"
    area-label="Painel da loja"
    root-path="/admin"
  >
    <ImpersonationBanner />
    <TrialBanner :subscription="subscription" />
    <OnboardingBar />
    <div v-if="tenantId" class="bell"><NotificationBell :tenant-id="tenantId" /></div>
    <slot />
  </AppSidebarShell>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Subscription } from '@/domain'
import { services } from '@/services/container'
import AppSidebarShell from '@/components/AppSidebarShell.vue'
import { getNav } from '@/features/registry'
import { useSessionStore } from '@/stores/session'
import ImpersonationBanner from '@/features/billing-platform/components/ImpersonationBanner.vue'
import TrialBanner from '@/features/billing-platform/components/TrialBanner.vue'
import OnboardingBar from '@/features/billing-platform/components/OnboardingBar.vue'
import NotificationBell from '@/features/tracking/components/NotificationBell.vue'
import { useEffectiveTenantId } from '@/features/billing-platform/public'

// A proteção por papel é feita pelo guard do router (meta.roles / padrão do layout 'admin').
const session = useSessionStore()
const tenantId = useEffectiveTenantId()
const subscription = ref<Subscription | null>(null)
watch(
  tenantId,
  async (id) => {
    try {
      subscription.value = id ? await services.billing.getSubscription(id) : null
    } catch {
      subscription.value = null
    }
  },
  { immediate: true },
)
const items = computed(() => getNav('admin', session.role))
</script>

<style scoped>
.bell {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 0.5rem;
}
</style>
