<template>
  <section class="page">
    <header class="head">
      <h1>Relatórios</h1>
      <UiButton variant="secondary" :disabled="!summary || empty" @click="exportCsv"
        >Exportar CSV</UiButton
      >
    </header>

    <form class="filters" role="search" aria-label="Período" @submit.prevent="load">
      <div class="presets" role="group" aria-label="Período">
        <button
          v-for="p in presets"
          :key="p"
          type="button"
          class="chip"
          :aria-pressed="preset === p"
          @click="setPreset(p)"
        >
          {{ PERIOD_LABEL[p] }}
        </button>
      </div>
      <template v-if="preset === 'custom'">
        <UiField v-model="custom.from" label="De" type="date" />
        <UiField v-model="custom.to" label="Até" type="date" :error="customError" />
        <UiButton type="submit">Aplicar</UiButton>
      </template>
    </form>

    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <UiSpinner v-if="loading && !summary" label="Carregando relatório" />
    <UiEmptyState
      v-else-if="empty"
      title="Sem pedidos no período"
      description="Escolha outro período para ver os números."
    />

    <template v-else-if="summary">
      <div class="cards" :aria-busy="loading">
        <article v-for="k in kpis" :key="k.label" class="card">
          <h2>{{ k.label }}</h2>
          <p class="big">{{ k.value }}</p>
          <p v-if="k.delta !== null" class="delta" :class="k.good ? 'up' : 'down'">
            {{ k.delta > 0 ? '+' : '' }}{{ k.delta }}% vs. período anterior
          </p>
        </article>
      </div>

      <div class="card">
        <BarChart
          title="Faturamento por dia"
          :bars="dayBars"
          :format="formatBRL"
          :tick-format="compactBRL"
          label-header="Dia"
          value-header="Faturamento"
        />
      </div>
      <div class="card">
        <BarChart
          title="Pedidos por hora"
          :bars="hourBars"
          label-header="Hora"
          value-header="Pedidos"
        />
      </div>

      <div class="grid2">
        <article class="card">
          <h2>Horários de pico</h2>
          <ol v-if="peaks.length" class="list">
            <li v-for="h in peaks" :key="h.hour">
              <span>{{ hourLabel(h.hour) }} – {{ hourLabel((h.hour + 1) % 24) }}</span
              ><strong>{{ h.orders }} pedidos</strong>
            </li>
          </ol>
          <p v-else class="muted">Sem dados.</p>
        </article>

        <article class="card">
          <h2>Top produtos</h2>
          <ol v-if="summary.topProducts.length" class="list">
            <li v-for="p in summary.topProducts" :key="p.productId">
              <span>{{ p.name }}</span><strong
                >{{ p.quantity }} un. · {{ formatBRL(p.revenueCents) }}</strong
              >
            </li>
          </ol>
          <p v-else class="muted">Sem dados.</p>
        </article>

        <article class="card">
          <h2>Forma de pagamento</h2>
          <ul class="list">
            <li v-for="m in methods" :key="m.key">
              <span>{{ m.label }}</span><strong>{{ m.orders }} · {{ formatBRL(m.revenue) }}</strong>
            </li>
          </ul>
        </article>

        <article class="card">
          <h2>Retirada x delivery</h2>
          <ul class="list">
            <li v-for="t in types" :key="t.key">
              <span>{{ t.label }}</span><strong>{{ t.orders }} · {{ formatBRL(t.revenue) }}</strong>
            </li>
          </ul>
        </article>

        <article class="card">
          <h2>Cupons mais usados</h2>
          <ol v-if="summary.topCoupons?.length" class="list">
            <li v-for="c in summary.topCoupons" :key="c.code">
              <code>{{ c.code }}</code><strong
                >{{ c.uses }} usos · {{ formatBRL(c.discountCents) }} em descontos</strong
              >
            </li>
          </ol>
          <p v-else class="muted">Nenhum cupom usado no período.</p>
        </article>

        <article class="card">
          <h2>Promoções automáticas</h2>
          <ol v-if="summary.topPromotions?.length" class="list">
            <li v-for="p in summary.topPromotions" :key="p.promotionId">
              <span>{{ p.name }}</span><strong
                >{{ p.uses }} pedidos · {{ formatBRL(p.discountCents) }} em descontos</strong
              >
            </li>
          </ol>
          <p v-else class="muted">Nenhuma promoção aplicada no período.</p>
        </article>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import type { ReportSummary } from '@/domain'
import { UiButton, UiEmptyState, UiField, UiSpinner } from '@/components/ui'
import { useServices } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'
import { formatBRL, toDateKey } from '@/utils/format'
import BarChart, { type Bar } from './components/BarChart.vue'
import { downloadCsv, reportToCsv } from './lib/csv'
import {
  PERIOD_LABEL,
  deltaPercent,
  emptyIfNoOrders,
  fillDays,
  hourLabel,
  peakHours,
  resolveRange,
  type PeriodPreset,
} from './lib/periods'

const services = useServices()
const session = useSessionStore()

const presets: PeriodPreset[] = ['today', '7d', '30d', 'custom']
const preset = ref<PeriodPreset>('7d')
const custom = reactive({ from: toDateKey(new Date()), to: toDateKey(new Date()) })
const customError = ref('')
const summary = ref<ReportSummary | null>(null)
const loading = ref(false)
const error = ref('')
const range = ref(resolveRange('7d'))

const empty = computed(() => !loading.value && emptyIfNoOrders(summary.value))

async function load() {
  customError.value = ''
  const r = resolveRange(preset.value, custom)
  if (!r) {
    customError.value = 'Informe um período válido (a data inicial não pode ser depois da final).'
    return
  }
  if (!session.tenantId) return
  range.value = r
  loading.value = true
  error.value = ''
  try {
    summary.value = await services.reports.summary(session.tenantId, r)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

function setPreset(p: PeriodPreset) {
  preset.value = p
  if (p !== 'custom') void load()
}

const compactBRL = (c: number) => `R$ ${Math.round(c / 100)}`

const kpis = computed(() => {
  const s = summary.value
  if (!s) return []
  const prev = s.previous
  return [
    {
      label: 'Faturamento',
      value: formatBRL(s.revenueCents),
      delta: deltaPercent(s.revenueCents, prev?.revenueCents),
      good: true,
    },
    {
      label: 'Pedidos',
      value: String(s.ordersCount),
      delta: deltaPercent(s.ordersCount, prev?.ordersCount),
      good: true,
    },
    {
      label: 'Ticket médio',
      value: formatBRL(s.avgTicketCents),
      delta: deltaPercent(s.avgTicketCents, prev?.avgTicketCents),
      good: true,
    },
    {
      label: 'Cancelamentos',
      value: String(s.cancelledCount),
      delta: deltaPercent(s.cancelledCount, prev?.cancelledCount),
      good: false,
    },
  ].map((k) => ({ ...k, good: k.delta === null ? true : k.good ? k.delta >= 0 : k.delta <= 0 }))
})

const dayBars = computed<Bar[]>(() =>
  summary.value && range.value
    ? fillDays(summary.value.byDay, range.value).map((d) => ({
        key: d.date,
        label: d.date.split('-').reverse().join('/'),
        short: d.date.slice(8) + '/' + d.date.slice(5, 7),
        value: d.revenueCents,
      }))
    : [],
)
const hourBars = computed<Bar[]>(() =>
  (summary.value?.byHour ?? []).map((h) => ({
    key: String(h.hour),
    label: hourLabel(h.hour),
    short: String(h.hour),
    value: h.orders,
  })),
)
const peaks = computed(() => peakHours(summary.value?.byHour))

const METHOD: Record<string, string> = { pix: 'Pix', card: 'Cartão', cash: 'Dinheiro' }
const methods = computed(() =>
  Object.entries(summary.value?.byPaymentMethod ?? {}).map(([k, n]) => ({
    key: k,
    label: METHOD[k] ?? k,
    orders: n ?? 0,
    revenue: summary.value?.revenueByPaymentMethod?.[k as 'pix'] ?? 0,
  })),
)
const types = computed(() =>
  (['delivery', 'pickup'] as const).map((k) => ({
    key: k,
    label: k === 'delivery' ? 'Delivery' : 'Retirada',
    orders: summary.value?.byDeliveryType?.[k]?.orders ?? 0,
    revenue: summary.value?.byDeliveryType?.[k]?.revenueCents ?? 0,
  })),
)

function exportCsv() {
  if (!summary.value || !range.value) return
  downloadCsv(
    `relatorio-${toDateKey(range.value.from)}_${toDateKey(range.value.to)}.csv`,
    reportToCsv(summary.value, range.value),
  )
}

onMounted(load)
</script>

<style scoped>
.page {
  display: grid;
  gap: 1rem;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
h1 {
  font-family: var(--font-heading);
  font-size: 1.5rem;
}
h2 {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--muted-foreground);
  margin-bottom: 0.5rem;
}
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem;
}
.presets {
  display: flex;
  gap: 0.375rem;
  flex-wrap: wrap;
}
.chip {
  border: 1px solid var(--border);
  background: var(--secondary);
  color: var(--foreground);
  border-radius: 9999px;
  padding: 0.25rem 0.875rem;
  font-size: 0.875rem;
}
.chip[aria-pressed='true'] {
  background: var(--primary);
  color: var(--primary-foreground);
  border-color: transparent;
}
.chip:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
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
.big {
  font-family: var(--font-heading);
  font-size: 1.5rem;
  font-weight: 600;
}
.delta {
  font-size: 0.8125rem;
}
.up {
  color: var(--success);
}
.down {
  color: var(--destructive);
}
.grid2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
  gap: 0.75rem;
}
.list {
  list-style: none;
  display: grid;
  gap: 0.375rem;
  font-size: 0.875rem;
}
.list li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
}
.muted {
  color: var(--muted-foreground);
}
.err {
  color: var(--destructive);
}
code {
  font-family: var(--font-mono);
}
</style>
