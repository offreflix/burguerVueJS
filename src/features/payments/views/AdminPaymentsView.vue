<template>
  <main class="page">
    <header class="head">
      <h1 class="title">Pagamentos</h1>
      <UiButton variant="secondary" size="sm" :loading="loading" @click="load">Atualizar</UiButton>
    </header>

    <p class="demo" role="note">
      Pagamentos simulados (modo demonstração) — nenhum valor real é cobrado.
    </p>

    <section class="summary" aria-label="Resumo do dia">
      <div class="card">
        <span class="k">Recebido hoje</span>
        <strong class="v">{{ formatBRL(summary.paidCents) }}</strong>
      </div>
      <div class="card">
        <span class="k">Pagamentos hoje</span>
        <strong class="v">{{ summary.count }}</strong>
      </div>
      <div class="card">
        <span class="k">Pendentes</span>
        <strong class="v">{{ summary.pending }}</strong>
      </div>
      <div class="card">
        <span class="k">Reembolsado hoje</span>
        <strong class="v">{{ formatBRL(summary.refundedCents) }}</strong>
      </div>
    </section>

    <form class="filters" @submit.prevent>
      <UiField label="Método">
        <template #default="{ id }">
          <select :id="id" v-model="methodFilter" class="control">
            <option value="">Todos</option>
            <option v-for="m in PAYMENT_METHODS" :key="m" :value="m">{{ METHOD_LABEL[m] }}</option>
          </select>
        </template>
      </UiField>
      <UiField label="Status">
        <template #default="{ id }">
          <select :id="id" v-model="statusFilter" class="control">
            <option value="">Todos</option>
            <option v-for="(label, s) in STATUS_LABEL" :key="s" :value="s">{{ label }}</option>
          </select>
        </template>
      </UiField>
    </form>

    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <UiSpinner v-if="loading && !all.length" label="Carregando pagamentos" />
    <UiEmptyState
      v-else-if="!filtered.length"
      title="Nenhum pagamento"
      description="Os pagamentos dos pedidos aparecem aqui."
    />

    <div v-else class="tableWrap">
      <table class="table">
        <caption class="sr">
          Lista de pagamentos
        </caption>
        <thead>
          <tr>
            <th scope="col">Data</th>
            <th scope="col">Pedido</th>
            <th scope="col">Método</th>
            <th scope="col">Valor</th>
            <th scope="col">Status</th>
            <th scope="col"><span class="sr">Ações</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in filtered" :key="p.id">
            <td>{{ formatDateTime(p.createdAt) }}</td>
            <td>#{{ orderNumbers[p.orderId] ?? p.orderId.slice(0, 6) }}</td>
            <td>
              {{ METHOD_LABEL[p.method] }}
              <span v-if="p.card" class="muted">{{ p.card.brand }} •••• {{ p.card.last4 }}</span>
            </td>
            <td>{{ formatBRL(p.amountCents) }}</td>
            <td><PaymentStatusBadge :status="p.status" /></td>
            <td>
              <UiButton
                v-if="p.status === 'paid'"
                size="sm"
                variant="destructive"
                @click="askRefund(p)"
              >
                Reembolsar
              </UiButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <UiModal v-model="confirmOpen" title="Reembolsar pagamento">
      <p v-if="target">
        Reembolsar <strong>{{ formatBRL(target.amountCents) }}</strong> do pedido #{{
          orderNumbers[target.orderId] ?? ''
        }}? Esta ação não pode ser desfeita.
      </p>
      <p v-if="refundError" class="err" role="alert">{{ refundError }}</p>
      <template #footer>
        <UiButton variant="ghost" @click="confirmOpen = false">Cancelar</UiButton>
        <UiButton variant="destructive" :loading="refunding" @click="doRefund"
          >Confirmar reembolso</UiButton
        >
      </template>
    </UiModal>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref } from 'vue'
import type { Payment } from '@/domain'
import { PAYMENT_METHODS } from '@/domain'
import { UiButton, UiEmptyState, UiField, UiModal, UiSpinner } from '@/components/ui'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'
import { formatBRL, formatDateTime, toDateKey } from '@/utils/format'
import PaymentStatusBadge from '../components/PaymentStatusBadge.vue'
import { METHOD_LABEL, STATUS_LABEL } from '../components/paymentLabels'
import { summarizeDay } from '../lib/summary'

const session = useSessionStore()
const tenantId = computed(() => session.tenantId)

const all = ref<Payment[]>([])
const orderNumbers = ref<Record<string, number>>({})
const loading = ref(false)
const error = ref<string | null>(null)
const methodFilter = ref('')
const statusFilter = ref('')

const filtered = computed(() =>
  all.value.filter(
    (p) =>
      (!methodFilter.value || p.method === methodFilter.value) &&
      (!statusFilter.value || p.status === statusFilter.value),
  ),
)
const summary = computed(() => summarizeDay(all.value, toDateKey(new Date())))

async function load() {
  const t = tenantId.value
  if (!t) return
  loading.value = true
  error.value = null
  try {
    all.value = (await services.payments.list?.(t)) ?? []
    const orders = await services.orders.list(t)
    orderNumbers.value = Object.fromEntries(orders.map((o) => [o.id, o.number]))
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const confirmOpen = ref(false)
const target = ref<Payment | null>(null)
const refunding = ref(false)
const refundError = ref<string | null>(null)

function askRefund(p: Payment) {
  target.value = p
  refundError.value = null
  confirmOpen.value = true
}
async function doRefund() {
  const t = tenantId.value
  if (!t || !target.value) return
  refunding.value = true
  refundError.value = null
  try {
    await services.payments.refund(t, target.value.id)
    confirmOpen.value = false
    await load()
  } catch (e) {
    refundError.value = errorMessage(e)
  } finally {
    refunding.value = false
  }
}

onMounted(load)
// Atualiza a lista quando outra aba/serviço altera pagamentos (mock: polling leve).
const poll = setInterval(() => void load(), 15000)
onScopeDispose(() => clearInterval(poll))
</script>

<style scoped>
.page {
  display: grid;
  gap: 1rem;
  padding: 1rem;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}
.title {
  font-size: 1.5rem;
  font-weight: 700;
}
.demo,
.muted {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
}
.card {
  display: grid;
  gap: 0.25rem;
  padding: 0.75rem 1rem;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 0.75rem;
}
.k {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.v {
  font-size: 1.25rem;
}
.filters {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.tableWrap {
  overflow-x: auto;
}
.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}
.table th,
.table td {
  text-align: left;
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}
.err {
  color: var(--destructive);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
