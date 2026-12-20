<template>
  <main class="wrap">
    <header class="head">
      <h1>Notificações <NotificationBell v-if="tenantId" :tenant-id="tenantId" /></h1>
    </header>
    <div class="tabs" role="tablist" aria-label="Seções">
      <button
        v-for="t in TABS"
        :key="t.id"
        role="tab"
        :aria-selected="tab === t.id"
        :class="{ on: tab === t.id }"
        @click="tab = t.id"
      >
        {{ t.label }}
      </button>
    </div>

    <section v-if="tab === 'center'" role="tabpanel" aria-label="Central">
      <UiButton size="sm" variant="secondary" :disabled="!unread" @click="readAll">
        Marcar todas como lidas
      </UiButton>
      <UiSpinner v-if="notes.loading.value && !notes.data.value" label="Carregando" />
      <UiEmptyState
        v-else-if="!notes.data.value?.length"
        title="Sem notificações"
        description="Novos pedidos, pagamentos e cancelamentos aparecem aqui."
      />
      <ul v-else class="list">
        <li v-for="n in notes.data.value" :key="n.id" :class="{ unread: !n.read }">
          <div>
            <strong>{{ n.title }}</strong>
            <p>{{ n.body }}</p>
            <small>{{ formatDateTime(n.createdAt) }}</small>
          </div>
          <UiButton v-if="!n.read" size="sm" variant="ghost" @click="markRead(n.id)">
            Marcar lida
          </UiButton>
        </li>
      </ul>
    </section>

    <section v-else role="tabpanel" aria-label="Caixa de saída">
      <p class="note">
        Mensagens ao cliente geradas a cada mudança de status. <strong>Modo demo:</strong> nada é
        enviado; use o link para abrir o WhatsApp com a mensagem pronta.
      </p>
      <UiEmptyState v-if="!outbox.data.value?.length" title="Caixa de saída vazia" />
      <ul v-else class="list">
        <li v-for="m in outbox.data.value" :key="m.id">
          <div>
            <UiBadge :tone="m.channel === 'whatsapp' ? 'success' : 'neutral'">
              {{ CHANNEL_LABEL[m.channel] }}
            </UiBadge>
            <strong> {{ m.to }}</strong>
            <p v-if="m.subject">
              <em>{{ m.subject }}</em>
            </p>
            <p>{{ m.body }}</p>
            <small>{{ formatDateTime(m.createdAt) }}</small>
          </div>
          <a v-if="m.link" :href="m.link" target="_blank" rel="noopener noreferrer" class="wa">
            Abrir no WhatsApp
          </a>
        </li>
      </ul>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { UiBadge, UiButton, UiEmptyState, UiSpinner } from '@/components/ui'
import { useRealtime } from '@/composables/useRealtime'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { useTenantStore } from '@/stores/tenant'
import { formatDateTime } from '@/utils/format'
import { ensureBridge } from './bridge'
import NotificationBell from './components/NotificationBell.vue'
import { CHANNEL_LABEL, outboxService } from './service'

const TABS = [
  { id: 'center', label: 'Central' },
  { id: 'outbox', label: 'Caixa de saída' },
] as const
const tab = ref<'center' | 'outbox'>('center')

const session = useSessionStore()
const tenantStore = useTenantStore()
const tenantId = computed(() => session.user?.tenantId ?? '')

const notes = useRealtime(
  () => services.notifications.list(tenantId.value),
  (cb) => services.notifications.subscribe(tenantId.value, cb),
)
const outbox = useRealtime(
  () => outboxService.list(tenantId.value),
  (cb) => outboxService.subscribe(tenantId.value, cb),
)
const unread = computed(() => notes.data.value?.filter((n) => !n.read).length ?? 0)

let stop = () => {}
onMounted(async () => {
  if (!tenantId.value) return
  const t = await tenantStore.loadById(tenantId.value)
  if (t)
    stop = ensureBridge({
      tenantId: t.id,
      slug: t.slug,
      storeName: t.name,
      origin: location.origin,
    })
})
onBeforeUnmount(() => stop())

async function markRead(id: string) {
  await services.notifications.markRead(tenantId.value, id)
  await notes.reload()
}
async function readAll() {
  await services.notifications.markAllRead(tenantId.value)
  await notes.reload()
}
</script>

<style scoped>
.wrap {
  max-width: 48rem;
  padding: 1rem;
}
h1 {
  font-family: var(--font-heading);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.tabs {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 1rem;
}
.tabs button {
  border: 1px solid var(--border);
  background: var(--secondary);
  color: var(--foreground);
  border-radius: 9999px;
  padding: 0.375rem 0.875rem;
  cursor: pointer;
}
.tabs button.on {
  background: var(--primary);
  color: var(--primary-foreground);
}
.tabs button:focus-visible,
.wa:focus-visible {
  outline: 2px solid var(--ring);
}
.list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.list li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.75rem 1rem;
  background: var(--card);
}
.list li.unread {
  border-left: 4px solid var(--primary);
}
.list p {
  margin: 0.25rem 0;
}
small,
.note {
  color: var(--muted-foreground);
}
.wa {
  align-self: center;
  color: var(--success);
  white-space: nowrap;
}
</style>
