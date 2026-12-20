<template>
  <section class="page">
    <h1>Visão geral</h1>
    <p class="muted">Resumo de hoje, {{ formatDate(new Date()) }}.</p>
    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <UiSpinner v-if="loading && !summary" label="Carregando resumo" />
    <div v-else-if="summary" class="cards">
      <article class="card">
        <h2>Faturamento</h2>
        <p class="big">{{ formatBRL(summary.revenueCents) }}</p>
        <p class="d">{{ vs(summary.revenueCents, summary.previous?.revenueCents) }}</p>
      </article>
      <article class="card">
        <h2>Pedidos</h2>
        <p class="big">{{ summary.ordersCount }}</p>
        <p class="d">{{ vs(summary.ordersCount, summary.previous?.ordersCount) }}</p>
      </article>
      <article class="card">
        <h2>Ticket médio</h2>
        <p class="big">{{ formatBRL(summary.avgTicketCents) }}</p>
      </article>
      <article class="card">
        <h2>Cancelamentos</h2>
        <p class="big">{{ summary.cancelledCount }}</p>
      </article>
      <article class="card wide">
        <h2>Mais vendido hoje</h2>
        <p class="big small">{{ summary.topProducts[0]?.name ?? 'Nenhuma venda ainda' }}</p>
      </article>
    </div>
    <nav class="links" aria-label="Atalhos">
      <UiButton to="/admin/reports" variant="secondary">Ver relatórios</UiButton>
      <UiButton to="/admin/coupons" variant="secondary">Gerenciar cupons</UiButton>
      <UiButton to="/admin/promotions" variant="secondary">Gerenciar promoções</UiButton>
    </nav>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { ReportSummary } from '@/domain'
import { UiButton, UiSpinner } from '@/components/ui'
import { useServices } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'
import { formatBRL, formatDate } from '@/utils/format'
import { deltaPercent, resolveRange } from './lib/periods'

const services = useServices()
const session = useSessionStore()
const summary = ref<ReportSummary | null>(null)
const loading = ref(false)
const error = ref('')

/** "Ontem" aqui = as 24h anteriores ao início de hoje (período anterior do resumo). */
function vs(cur: number, prev?: number) {
  const d = deltaPercent(cur, prev)
  return d === null ? '' : `${d > 0 ? '+' : ''}${d}% vs. ontem`
}

onMounted(async () => {
  const r = resolveRange('today')
  if (!r || !session.tenantId) return
  loading.value = true
  try {
    summary.value = await services.reports.summary(session.tenantId, r)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.page {
  display: grid;
  gap: 1rem;
}
h1 {
  font-family: var(--font-heading);
  font-size: 1.5rem;
}
h2 {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--muted-foreground);
}
.muted {
  color: var(--muted-foreground);
}
.err {
  color: var(--destructive);
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
}
.card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1rem;
}
.wide {
  grid-column: 1 / -1;
}
.big {
  font-family: var(--font-heading);
  font-size: 1.5rem;
  font-weight: 600;
}
.big.small {
  font-size: 1.125rem;
}
.d {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.links {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
</style>
