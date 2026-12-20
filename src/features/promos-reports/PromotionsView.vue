<template>
  <section class="page">
    <header class="head">
      <h1>Promoções</h1>
      <UiButton @click="openNew">Nova promoção</UiButton>
    </header>
    <p class="muted">
      Aplicadas automaticamente no carrinho, antes do cupom (o cupom incide sobre o valor já com a
      promoção).
    </p>

    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <UiSpinner v-if="loading && !promotions.length" label="Carregando promoções" />
    <UiEmptyState
      v-else-if="!promotions.length"
      title="Nenhuma promoção"
      description="Crie a primeira promoção para aumentar o ticket médio."
    />

    <div v-else class="wrap" role="region" aria-label="Lista de promoções" tabindex="0">
      <table>
        <thead>
          <tr>
            <th scope="col">Nome</th>
            <th scope="col">Regra</th>
            <th scope="col">Produtos</th>
            <th scope="col">Vigência</th>
            <th scope="col">Status</th>
            <th scope="col"><span class="sr">Ações</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in promotions" :key="p.id">
            <th scope="row">{{ p.name }}</th>
            <td>
              {{ promotionSummary(p) }}
              <template v-if="p.kind === 'combo'"> · {{ formatBRL(p.comboPriceCents) }}</template>
            </td>
            <td>{{ p.productIds.map(productName).join(', ') }}</td>
            <td>{{ validity(p) }}</td>
            <td>
              <UiBadge :tone="status(p).tone">{{ status(p).label }}</UiBadge>
            </td>
            <td class="actions">
              <UiButton size="sm" variant="secondary" @click="toggle(p)">{{
                p.active ? 'Pausar' : 'Ativar'
              }}</UiButton>
              <UiButton size="sm" variant="secondary" @click="edit(p)">Editar</UiButton>
              <UiButton
                size="sm"
                variant="destructive"
                :aria-label="`Excluir promoção ${p.name}`"
                @click="toDelete = p"
                >Excluir</UiButton
              >
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <PromotionFormModal v-model="formOpen" :promotion="editing" :products="products" :save="save" />

    <UiModal
      :model-value="!!toDelete"
      title="Excluir promoção"
      @update:model-value="toDelete = null"
    >
      <p>
        Excluir a promoção <strong>{{ toDelete?.name }}</strong>? Esta ação não pode ser desfeita.
      </p>
      <template #footer>
        <UiButton variant="ghost" @click="toDelete = null">Cancelar</UiButton>
        <UiButton variant="destructive" @click="confirmDelete">Excluir</UiButton>
      </template>
    </UiModal>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Product, Promotion } from '@/domain'
import { UiBadge, UiButton, UiEmptyState, UiModal, UiSpinner } from '@/components/ui'
import { useServices } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'
import { formatBRL, formatDate } from '@/utils/format'
import PromotionFormModal from './components/PromotionFormModal.vue'
import { promotionSummary, type PromotionFormDraft } from './lib/promotionForm'

const services = useServices()
const session = useSessionStore()
const tenantId = computed(() => session.tenantId ?? '')

const promotions = ref<Promotion[]>([])
const products = ref<Product[]>([])
const loading = ref(false)
const error = ref('')
const formOpen = ref(false)
const editing = ref<Promotion | null>(null)
const toDelete = ref<Promotion | null>(null)

const productName = (id: string) => products.value.find((p) => p.id === id)?.name ?? id

function status(p: Promotion): {
  label: string
  tone: 'success' | 'neutral' | 'warning' | 'danger'
} {
  const now = new Date().toISOString()
  if (!p.active) return { label: 'Pausada', tone: 'neutral' }
  if (p.expiresAt && now > p.expiresAt) return { label: 'Expirada', tone: 'danger' }
  if (p.startsAt && now < p.startsAt) return { label: 'Agendada', tone: 'warning' }
  return { label: 'Ativa', tone: 'success' }
}

const validity = (p: Promotion) =>
  p.startsAt || p.expiresAt
    ? `${p.startsAt ? formatDate(p.startsAt) : '…'} – ${p.expiresAt ? formatDate(p.expiresAt) : '…'}`
    : 'Sem prazo'

async function load() {
  if (!tenantId.value) return
  loading.value = true
  error.value = ''
  try {
    ;[promotions.value, products.value] = await Promise.all([
      services.promotions.list(tenantId.value),
      services.menu.listProducts(tenantId.value),
    ])
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

function openNew() {
  editing.value = null
  formOpen.value = true
}
function edit(p: Promotion) {
  editing.value = p
  formOpen.value = true
}

async function save(draft: PromotionFormDraft) {
  await services.promotions.save(tenantId.value, draft)
  await load()
}

async function toggle(p: Promotion) {
  try {
    const { tenantId: _t, ...rest } = p
    await services.promotions.save(tenantId.value, { ...rest, active: !p.active })
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

async function confirmDelete() {
  const p = toDelete.value
  toDelete.value = null
  if (!p) return
  try {
    await services.promotions.remove(tenantId.value, p.id)
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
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
.muted {
  color: var(--muted-foreground);
  font-size: 0.875rem;
}
.err {
  color: var(--destructive);
}
.wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.wrap:focus-visible {
  outline: 2px solid var(--ring);
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}
th,
td {
  padding: 0.625rem 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}
thead th {
  color: var(--muted-foreground);
  font-weight: 500;
}
.actions {
  display: flex;
  gap: 0.375rem;
  justify-content: flex-end;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
