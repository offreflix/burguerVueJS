<template>
  <main class="bp-page">
    <nav aria-label="Navegação">
      <RouterLink class="bp-link" to="/platform/stores">← Todas as lojas</RouterLink>
    </nav>
    <UiSpinner v-if="loading" label="Carregando loja" />
    <UiEmptyState v-else-if="!row" title="Loja não encontrada" />
    <template v-else>
      <header class="bp-row bp-spread">
        <div>
          <h1>{{ row.name }}</h1>
          <p class="bp-muted">/{{ row.slug }} · criada em {{ formatDate(row.createdAt) }}</p>
        </div>
        <UiBadge :tone="HEALTH_TONE[row.health]">{{ HEALTH_LABEL[row.health] }}</UiBadge>
      </header>
      <p v-if="row.simulated" class="bp-notice" role="status">
        Loja simulada para demonstração: não existe nos serviços (sem faturas nem impersonação).
      </p>
      <p v-if="message" class="bp-notice" role="status">{{ message }}</p>

      <section class="bp-grid" aria-label="Resumo">
        <div class="bp-card">
          <span class="bp-muted">Plano</span>
          <p class="bp-kpi">{{ row.planName }}</p>
        </div>
        <div class="bp-card">
          <span class="bp-muted">MRR</span>
          <p class="bp-kpi">{{ formatBRL(row.mrrCents) }}</p>
        </div>
        <div class="bp-card">
          <span class="bp-muted">Receita (GMV)</span>
          <p class="bp-kpi">{{ formatBRL(row.revenueCents) }}</p>
        </div>
        <div class="bp-card">
          <span class="bp-muted">Pedidos</span>
          <p class="bp-kpi">{{ row.ordersCount }}</p>
        </div>
      </section>

      <section class="bp-card" aria-labelledby="ac">
        <h2 id="ac">Ações</h2>
        <div class="bp-row">
          <UiButton variant="secondary" :disabled="row.simulated" @click="impersonate"
            >Entrar como esta loja</UiButton
          >
          <UiButton
            :variant="row.health === 'suspended' ? 'primary' : 'destructive'"
            @click="confirmOpen = true"
          >
            {{ row.health === 'suspended' ? 'Reativar loja' : 'Suspender loja' }}
          </UiButton>
        </div>
      </section>

      <section v-if="!row.simulated" class="bp-card" aria-labelledby="fat">
        <h2 id="fat">Faturas</h2>
        <UiEmptyState v-if="!invoices.length" title="Sem faturas" />
        <div v-else class="bp-table-wrap">
          <table class="bp-table">
            <caption class="sr">
              Faturas da loja
            </caption>
            <thead>
              <tr>
                <th scope="col">Nº</th>
                <th scope="col">Vencimento</th>
                <th scope="col" class="bp-num">Valor</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="i in invoices" :key="i.id">
                <td>{{ i.number ?? i.id }}</td>
                <td>{{ formatDate(i.dueAt) }}</td>
                <td class="bp-num">{{ formatBRL(i.amountCents) }}</td>
                <td>
                  <UiBadge :tone="INVOICE_TONE[i.status]">{{ INVOICE_LABEL[i.status] }}</UiBadge>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <ConfirmDialog
      :open="confirmOpen"
      :title="row?.health === 'suspended' ? 'Reativar loja?' : 'Suspender loja?'"
      :message="`Confirmar a ação para ${row?.name ?? 'a loja'}?`"
      confirm-label="Confirmar"
      @confirm="toggle"
      @cancel="confirmOpen = false"
    />
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { Invoice } from '@/domain'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { UiBadge, UiButton, UiEmptyState, UiSpinner } from '@/components/ui'
import { services } from '@/services/container'
import { formatBRL, formatDate } from '@/utils/format'
import { useImpersonation } from '../composables'
import { INVOICE_LABEL, INVOICE_TONE } from '../lib/plans'
import { HEALTH_LABEL, HEALTH_TONE } from '../lib/platform'
import { usePlatformStores } from '../usePlatformStores'
import '../styles.css'

const route = useRoute()
const router = useRouter()
const { rows, loading, setSuspended, refresh } = usePlatformStores()
const imp = useImpersonation()
const invoices = ref<Invoice[]>([])
const confirmOpen = ref(false)
const message = ref('')

const row = computed(() => rows.value.find((r) => r.id === route.params.id) ?? null)

onMounted(async () => {
  const id = String(route.params.id)
  if (!id.startsWith('sim-')) invoices.value = await services.billing.listInvoices(id)
})

async function toggle() {
  confirmOpen.value = false
  if (!row.value) return
  await setSuspended(row.value, row.value.health !== 'suspended')
  await refresh()
  message.value = 'Status da loja atualizado.'
}

function impersonate() {
  if (!row.value || row.value.simulated) return
  imp.start(row.value.id)
  void router.push('/admin')
}
</script>

<style scoped>
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
