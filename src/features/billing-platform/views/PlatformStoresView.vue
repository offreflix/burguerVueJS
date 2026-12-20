<template>
  <main class="bp-page">
    <header class="bp-row bp-spread">
      <div>
        <span class="bp-eyebrow">Plataforma</span>
        <h1>Lojas e receita</h1>
      </div>
      <label class="bp-row">
        <input v-model="includeSimulated" type="checkbox" />
        <span class="bp-muted">Incluir lojas simuladas (demo)</span>
      </label>
    </header>

    <p v-if="error" class="bp-error" role="alert">{{ error }}</p>

    <section class="bp-grid" aria-label="Métricas SaaS">
      <div class="bp-card">
        <span class="bp-muted">MRR</span>
        <p class="bp-kpi">{{ formatBRL(metrics.mrrCents) }}</p>
      </div>
      <div class="bp-card">
        <span class="bp-muted">ARR</span>
        <p class="bp-kpi">{{ formatBRL(metrics.arrCents) }}</p>
      </div>
      <div class="bp-card">
        <span class="bp-muted">Churn (simulado)</span>
        <p class="bp-kpi">{{ metrics.churnPercent.toLocaleString('pt-BR') }}%</p>
      </div>
      <div class="bp-card">
        <span class="bp-muted">Inadimplência</span>
        <p class="bp-kpi">{{ formatBRL(metrics.delinquentCents) }}</p>
        <span class="bp-muted">{{ metrics.delinquent }} loja(s)</span>
      </div>
      <div class="bp-card">
        <span class="bp-muted">Lojas pagantes</span>
        <p class="bp-kpi">{{ metrics.paying }} / {{ metrics.stores }}</p>
        <span class="bp-muted">{{ metrics.trialing }} em teste</span>
      </div>
      <div class="bp-card">
        <span class="bp-muted">ARPU</span>
        <p class="bp-kpi">{{ formatBRL(metrics.arpuCents) }}</p>
      </div>
    </section>

    <section class="bp-card" aria-labelledby="lojas">
      <div class="bp-row bp-spread">
        <h2 id="lojas">Lojas</h2>
        <div class="bp-row">
          <label class="sr" for="q">Buscar loja</label>
          <input id="q" v-model="query" class="bp-select" type="search" placeholder="Buscar loja" />
          <label class="sr" for="f">Filtrar por status</label>
          <select id="f" v-model="filter" class="bp-select">
            <option value="">Todos os status</option>
            <option v-for="(label, k) in HEALTH_LABEL" :key="k" :value="k">{{ label }}</option>
          </select>
        </div>
      </div>
      <UiSpinner v-if="loading && !rows.length" label="Carregando lojas" />
      <UiEmptyState v-else-if="!filtered.length" title="Nenhuma loja encontrada" />
      <div v-else class="bp-table-wrap">
        <table class="bp-table">
          <caption class="sr">
            Lojas da plataforma
          </caption>
          <thead>
            <tr>
              <th scope="col">Loja</th>
              <th scope="col">Plano</th>
              <th scope="col">Status</th>
              <th scope="col" class="bp-num">MRR</th>
              <th scope="col" class="bp-num">Receita (GMV)</th>
              <th scope="col" class="bp-num">Pedidos</th>
              <th scope="col"><span class="sr">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in filtered" :key="r.id">
              <td>
                <RouterLink class="bp-link" :to="`/platform/stores/${r.id}`">{{
                  r.name
                }}</RouterLink>
                <UiBadge v-if="r.simulated">demo</UiBadge>
              </td>
              <td>{{ r.planName }}</td>
              <td>
                <UiBadge :tone="HEALTH_TONE[r.health]">{{ HEALTH_LABEL[r.health] }}</UiBadge>
              </td>
              <td class="bp-num">{{ formatBRL(r.mrrCents) }}</td>
              <td class="bp-num">{{ formatBRL(r.revenueCents) }}</td>
              <td class="bp-num">{{ r.ordersCount }}</td>
              <td>
                <UiButton
                  size="sm"
                  :variant="r.health === 'suspended' ? 'secondary' : 'ghost'"
                  @click="pending = r"
                >
                  {{ r.health === 'suspended' ? 'Reativar' : 'Suspender' }}
                  <span class="sr">{{ r.name }}</span>
                </UiButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <ConfirmDialog
      :open="!!pending"
      :title="pending?.health === 'suspended' ? 'Reativar loja?' : 'Suspender loja?'"
      :message="
        pending?.health === 'suspended'
          ? `${pending?.name} voltará a receber pedidos.`
          : `${pending?.name} deixará de receber pedidos e a vitrine ficará indisponível.`
      "
      :confirm-label="pending?.health === 'suspended' ? 'Reativar' : 'Suspender'"
      @confirm="confirm"
      @cancel="pending = null"
    />
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { UiBadge, UiButton, UiEmptyState, UiSpinner } from '@/components/ui'
import { formatBRL } from '@/utils/format'
import { HEALTH_LABEL, HEALTH_TONE, type StoreRow } from '../lib/platform'
import { usePlatformStores } from '../usePlatformStores'
import '../styles.css'

const { rows, metrics, loading, error, includeSimulated, setSuspended } = usePlatformStores()
const query = ref('')
const filter = ref('')
const pending = ref<StoreRow | null>(null)

const filtered = computed(() =>
  rows.value.filter(
    (r) =>
      (!filter.value || r.health === filter.value) &&
      r.name.toLowerCase().includes(query.value.trim().toLowerCase()),
  ),
)

async function confirm() {
  const r = pending.value
  pending.value = null
  if (r) await setSuspended(r, r.health !== 'suspended')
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
