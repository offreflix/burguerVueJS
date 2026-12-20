<template>
  <main class="receipt">
    <UiSpinner v-if="loading" label="Carregando recibo" />
    <p v-else-if="error || !invoice" class="bp-error" role="alert">
      {{ error ?? 'Recibo não encontrado.' }}
    </p>
    <article v-else class="paper" aria-labelledby="rt">
      <header>
        <h1 id="rt">Recibo de pagamento</h1>
        <p class="bp-muted">Nº {{ invoice.number ?? invoice.id }}</p>
      </header>
      <dl>
        <div>
          <dt>Loja</dt>
          <dd>{{ tenant?.name ?? '—' }}</dd>
        </div>
        <div>
          <dt>Descrição</dt>
          <dd>{{ invoice.description ?? 'Assinatura' }}</dd>
        </div>
        <div>
          <dt>Emitida em</dt>
          <dd>{{ formatDate(invoice.issuedAt) }}</dd>
        </div>
        <div>
          <dt>Paga em</dt>
          <dd>{{ invoice.paidAt ? formatDateTime(invoice.paidAt) : '—' }}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{{ INVOICE_LABEL[invoice.status] }}</dd>
        </div>
        <div class="total">
          <dt>Total</dt>
          <dd>{{ formatBRL(invoice.amountCents) }}</dd>
        </div>
      </dl>
      <p class="bp-muted">Documento de demonstração, sem valor fiscal. Pagamento simulado.</p>
      <div class="actions">
        <UiButton @click="print">Imprimir</UiButton>
        <UiButton to="/admin/billing" variant="secondary">Voltar</UiButton>
      </div>
    </article>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import type { Invoice, Tenant } from '@/domain'
import { UiButton, UiSpinner } from '@/components/ui'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { formatBRL, formatDate, formatDateTime } from '@/utils/format'
import { useEffectiveTenantId } from '../composables'
import { INVOICE_LABEL } from '../lib/plans'
import '../styles.css'

const route = useRoute()
const tenantId = useEffectiveTenantId()
const invoice = ref<Invoice | null>(null)
const tenant = ref<Tenant | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)

const print = () => window.print()

onMounted(async () => {
  try {
    const id = tenantId.value
    if (!id) throw new Error('Loja não selecionada.')
    const [list, t] = await Promise.all([
      services.billing.listInvoices(id),
      services.tenants.getById(id),
    ])
    invoice.value = list.find((i) => i.id === route.params.id) ?? null
    tenant.value = t
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.receipt {
  display: grid;
  place-items: start center;
  padding: 2rem 1rem;
}
.paper {
  width: min(36rem, 100%);
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
h1 {
  font-family: var(--font-heading);
  font-size: 1.5rem;
  margin: 0;
}
dl {
  margin: 0;
  display: flex;
  flex-direction: column;
}
dl > div {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--border);
}
dt {
  color: var(--muted-foreground);
}
dd {
  margin: 0;
  font-weight: 500;
}
.total dd {
  font-size: 1.25rem;
}
.actions {
  display: flex;
  gap: 0.5rem;
}
@media print {
  .actions {
    display: none;
  }
  .paper {
    border: 0;
  }
}
</style>
