<template>
  <section class="page">
    <header class="head">
      <h1>Cupons</h1>
      <UiButton @click="openNew">Novo cupom</UiButton>
    </header>

    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <UiSpinner v-if="loading && !coupons.length" label="Carregando cupons" />
    <UiEmptyState
      v-else-if="!coupons.length"
      title="Nenhum cupom"
      description="Crie o primeiro cupom para atrair pedidos."
    />

    <div v-else class="wrap" role="region" aria-label="Lista de cupons" tabindex="0">
      <table>
        <thead>
          <tr>
            <th scope="col">Código</th>
            <th scope="col">Desconto</th>
            <th scope="col">Regras</th>
            <th scope="col">Validade</th>
            <th scope="col" class="num">Usos</th>
            <th scope="col">Status</th>
            <th scope="col"><span class="sr">Ações</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in coupons" :key="c.id">
            <th scope="row">
              <code>{{ c.code }}</code>
              <small v-if="c.description">{{ c.description }}</small>
            </th>
            <td>{{ discountLabel(c) }}</td>
            <td>{{ restrictionsLabel(c, catName).join(' · ') || '—' }}</td>
            <td>{{ validity(c) }}</td>
            <td class="num">{{ c.usedCount }}{{ c.maxUses ? ` / ${c.maxUses}` : '' }}</td>
            <td>
              <UiBadge :tone="status(c).tone">{{ status(c).label }}</UiBadge>
            </td>
            <td class="actions">
              <UiButton size="sm" variant="secondary" @click="toggle(c)">{{
                c.active ? 'Desativar' : 'Ativar'
              }}</UiButton>
              <UiButton size="sm" variant="secondary" @click="edit(c)">Editar</UiButton>
              <UiButton
                size="sm"
                variant="destructive"
                :aria-label="`Excluir cupom ${c.code}`"
                @click="toDelete = c"
                >Excluir</UiButton
              >
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <CouponFormModal v-model="formOpen" :coupon="editing" :categories="categories" :save="save" />

    <UiModal :model-value="!!toDelete" title="Excluir cupom" @update:model-value="toDelete = null">
      <p>
        Excluir o cupom <strong>{{ toDelete?.code }}</strong>? Esta ação não pode ser desfeita.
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
import type { Category, Coupon } from '@/domain'
import { UiBadge, UiButton, UiEmptyState, UiModal, UiSpinner } from '@/components/ui'
import { useServices } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'
import { formatDate } from '@/utils/format'
import CouponFormModal from './components/CouponFormModal.vue'
import { discountLabel, restrictionsLabel } from './lib/couponLabels'
import type { CouponDraft } from './lib/couponForm'

const services = useServices()
const session = useSessionStore()
const tenantId = computed(() => session.tenantId ?? '')

const coupons = ref<Coupon[]>([])
const categories = ref<Category[]>([])
const loading = ref(false)
const error = ref('')
const formOpen = ref(false)
const editing = ref<Coupon | null>(null)
const toDelete = ref<Coupon | null>(null)

const catName = (id: string) => categories.value.find((c) => c.id === id)?.name ?? id

function status(c: Coupon): { label: string; tone: 'success' | 'neutral' | 'warning' | 'danger' } {
  const now = new Date().toISOString()
  if (!c.active) return { label: 'Inativo', tone: 'neutral' }
  if (c.expiresAt && now > c.expiresAt) return { label: 'Expirado', tone: 'danger' }
  if (c.maxUses !== undefined && c.usedCount >= c.maxUses)
    return { label: 'Esgotado', tone: 'warning' }
  if (c.startsAt && now < c.startsAt) return { label: 'Agendado', tone: 'warning' }
  return { label: 'Ativo', tone: 'success' }
}

const validity = (c: Coupon) =>
  c.startsAt || c.expiresAt
    ? `${c.startsAt ? formatDate(c.startsAt) : '…'} – ${c.expiresAt ? formatDate(c.expiresAt) : '…'}`
    : 'Sem prazo'

async function load() {
  if (!tenantId.value) return
  loading.value = true
  error.value = ''
  try {
    ;[coupons.value, categories.value] = await Promise.all([
      services.coupons.list(tenantId.value),
      services.menu.listCategories(tenantId.value),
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
function edit(c: Coupon) {
  editing.value = c
  formOpen.value = true
}

async function save(draft: CouponDraft) {
  await services.coupons.save(tenantId.value, draft)
  await load()
}

async function toggle(c: Coupon) {
  try {
    const { id, tenantId: _t, usedCount: _u, usedBy: _b, ...rest } = c
    await services.coupons.save(tenantId.value, { ...rest, id, active: !c.active })
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

async function confirmDelete() {
  const c = toDelete.value
  toDelete.value = null
  if (!c) return
  try {
    await services.coupons.remove(tenantId.value, c.id)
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
th small {
  display: block;
  font-weight: 400;
  color: var(--muted-foreground);
}
code {
  font-family: var(--font-mono);
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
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
