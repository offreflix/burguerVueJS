<template>
  <RouterLink to="/admin/notifications" class="bell" :aria-label="label">
    <span aria-hidden="true">🔔</span>
    <span v-if="unread" class="count" aria-hidden="true">{{ unread > 99 ? '99+' : unread }}</span>
  </RouterLink>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useRealtime } from '@/composables/useRealtime'
import { services } from '@/services/container'

/** Sino com contador de não lidas. Para o layout admin: `<NotificationBell :tenant-id="..." />`. */
const props = defineProps<{ tenantId: string }>()
const { data } = useRealtime(
  () => services.notifications.list(props.tenantId, { unreadOnly: true }),
  (cb) => services.notifications.subscribe(props.tenantId, cb),
)
const unread = computed(() => data.value?.length ?? 0)
const label = computed(() => `Notificações${unread.value ? `, ${unread.value} não lidas` : ''}`)
</script>

<style scoped>
.bell {
  position: relative;
  display: inline-flex;
  padding: 0.375rem;
  border-radius: 9999px;
  text-decoration: none;
}
.bell:focus-visible {
  outline: 2px solid var(--ring);
}
.count {
  position: absolute;
  top: -0.125rem;
  right: -0.25rem;
  min-width: 1.125rem;
  height: 1.125rem;
  padding: 0 0.25rem;
  border-radius: 9999px;
  background: var(--destructive);
  color: var(--background);
  font-size: 0.6875rem;
  display: grid;
  place-items: center;
}
</style>
