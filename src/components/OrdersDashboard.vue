<template>
  <div class="burgerTable">
    <AppMessage v-show="msg" :msg="msg" />

    <div v-if="loading && burgers.length === 0" class="card state" role="status" aria-busy="true">
      <span class="eyebrow">Carregando</span>
      <div class="skeleton" aria-hidden="true"></div>
      <div class="skeleton" aria-hidden="true"></div>
      <div class="skeleton" aria-hidden="true"></div>
      <p>Carregando pedidos...</p>
    </div>

    <div v-else-if="error && burgers.length === 0" class="card state" role="alert">
      <span class="eyebrow">Erro</span>
      <p>{{ error }}</p>
      <button type="button" class="btn" @click="store.fetchBurgers()">Tentar de novo</button>
    </div>

    <div v-else-if="burgers.length === 0" class="empty card">
      <span class="eyebrow">Sem pedidos</span>
      <p>Nenhum pedido por aqui ainda.</p>
      <router-link to="/" class="btn">Montar um burger</router-link>
    </div>

    <div v-else class="card enter">
      <div class="card-accent" aria-hidden="true"></div>

      <div class="toolbar">
        <div class="chips" role="group" aria-label="Filtrar por status">
          <button
            type="button"
            class="chip"
            :aria-pressed="statusFilter === ''"
            @click="statusFilter = ''"
          >
            Todos
          </button>
          <button
            v-for="s in status"
            :key="s.id"
            type="button"
            class="chip"
            :aria-pressed="statusFilter === s.type"
            @click="statusFilter = s.type"
          >
            {{ s.type }}
          </button>
        </div>
        <label class="search">
          <span class="sr-only">Buscar por nome</span>
          <input
            v-model="search"
            type="search"
            class="control"
            placeholder="Buscar por nome"
            autocomplete="off"
          />
        </label>
        <label class="sort">
          <span class="sr-only">Ordenar</span>
          <select v-model="sortBy" class="control">
            <option value="recent">Mais recentes primeiro</option>
            <option value="number">Por número</option>
          </select>
        </label>
      </div>

      <p class="counter" role="status" aria-live="polite">
        {{ visibleBurgers.length }} de {{ burgers.length }}
        {{ burgers.length === 1 ? 'pedido' : 'pedidos' }}
      </p>

      <p v-if="visibleBurgers.length === 0" class="noResults">
        Nenhum pedido corresponde aos filtros.
      </p>

      <table v-else class="ordersTable">
        <caption class="sr-only">
          Lista de pedidos
        </caption>
        <thead>
          <tr>
            <th scope="col" class="orderId">#</th>
            <th scope="col">Cliente</th>
            <th scope="col">Pão</th>
            <th scope="col">Carne</th>
            <th scope="col">Opcionais</th>
            <th scope="col">Status</th>
            <th scope="col">Ações</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="burger in visibleBurgers" :key="burger.id">
            <td class="orderNumber" data-label="#">{{ store.displayNumber(burger) }}</td>
            <td class="name" data-label="Cliente">{{ burger.name }}</td>
            <td data-label="Pão">{{ burger.bread }}</td>
            <td data-label="Carne">{{ burger.meat }}</td>
            <td data-label="Opcionais">
              <ul class="optionalList">
                <li v-for="optional in burger.optionals" :key="optional">
                  {{ optional }}
                </li>
              </ul>
            </td>
            <td data-label="Status">
              <span class="badge" :data-status="burger.status">{{ burger.status }}</span>
            </td>
            <td class="actions" data-label="Ações">
              <select
                name="status"
                class="status control"
                :value="burger.status"
                :aria-label="`Status do pedido ${store.displayNumber(burger)}`"
                @change="updateBurger($event, burger)"
              >
                <option v-for="s in status" :key="s.id" :value="s.type">
                  {{ s.type }}
                </option>
              </select>
              <button
                type="button"
                class="btn btn-destructive deleteBtn"
                @click="askCancel(burger)"
              >
                Cancelar
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="undoable" class="undo" role="status">
      <span>Pedido N.º{{ store.displayNumber(undoable) }} cancelado.</span>
      <button type="button" class="btn" @click="undo">Desfazer</button>
    </div>

    <ConfirmDialog
      :open="pending !== null"
      title="Cancelar pedido"
      :message="
        pending
          ? `Cancelar o pedido N.º${store.displayNumber(pending)} de ${pending.name}?`
          : ''
      "
      confirm-label="Cancelar pedido"
      cancel-label="Voltar"
      @confirm="confirmCancel"
      @cancel="pending = null"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import type { Burger, Status } from '@/types'
import AppMessage from './AppMessage.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import { useIngredientsStore } from '@/stores/ingredients'
import { useBurgersStore } from '@/stores/burgers'
import { useMessageStore } from '@/stores/message'

const { status } = storeToRefs(useIngredientsStore())
const ingredients = useIngredientsStore()
const store = useBurgersStore()
const { burgers, loading, error } = storeToRefs(store)
const { text: msg } = storeToRefs(useMessageStore())

const statusFilter = ref<Status | ''>('')
const search = ref('')
const sortBy = ref<'recent' | 'number'>('recent')

const visibleBurgers = computed(() => {
  const q = search.value.trim().toLowerCase()
  const list = burgers.value.filter(
    (b) =>
      (statusFilter.value === '' || b.status === statusFilter.value) &&
      (q === '' || b.name.toLowerCase().includes(q)),
  )
  const dir = sortBy.value === 'recent' ? -1 : 1
  return [...list].sort((a, b) => dir * (store.displayNumber(a) - store.displayNumber(b)))
})

async function updateBurger(event: Event, burger: Burger) {
  const el = event.target as HTMLSelectElement
  const value = el.value as Status
  if (!value || value === burger.status) return
  await store.updateStatus(burger.id, value)
  const current = burgers.value.find((b) => b.id === burger.id)
  // Reverte o select se a atualização falhou
  if (!current || current.status !== value) el.value = current?.status ?? burger.status
}

const pending = ref<Burger | null>(null)
const undoable = ref<Burger | null>(null)
let undoTimer: ReturnType<typeof setTimeout> | undefined

function askCancel(burger: Burger) {
  pending.value = burger
}

async function confirmCancel() {
  const burger = pending.value
  pending.value = null
  if (!burger) return
  await store.removeBurger(burger.id)
  if (burgers.value.some((b) => b.id === burger.id)) return
  undoable.value = burger
  clearTimeout(undoTimer)
  undoTimer = setTimeout(() => (undoable.value = null), 6000)
}

async function undo() {
  const burger = undoable.value
  if (!burger) return
  clearTimeout(undoTimer)
  undoable.value = null
  await store.restoreBurger(burger)
}

onMounted(() => {
  store.fetchBurgers()
  ingredients.fetchStatus()
})

onBeforeUnmount(() => clearTimeout(undoTimer))
</script>

<style scoped>
.burgerTable {
  max-width: 72rem;
  margin: 0 auto;
}

.ordersTable {
  width: 100%;
  border-collapse: collapse;
}

.ordersTable th,
.ordersTable td {
  padding: 0.875rem 1.25rem;
  text-align: left;
  vertical-align: middle;
}

.ordersTable th {
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: 500;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted-foreground);
  border-bottom: 1px solid color-mix(in oklch, var(--border) 80%, transparent);
}

.ordersTable tbody tr {
  font-size: 0.875rem;
  border-bottom: 1px solid color-mix(in oklch, var(--border) 50%, transparent);
  transition: background-color 0.2s ease-out;
}

.ordersTable tbody tr:last-child {
  border-bottom: 0;
}

.ordersTable tbody tr:hover {
  background: color-mix(in oklch, var(--muted) 50%, transparent);
}

.orderNumber {
  font-family: var(--font-mono);
  color: var(--muted-foreground);
}

.name {
  font-weight: 500;
}

.optionalList {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  list-style: none;
}

.optionalList li {
  padding: 0.125rem 0.5rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  background: var(--muted);
  color: var(--muted-foreground);
}

.actions {
  display: flex;
  gap: 0.5rem;
}

.ordersTable td.actions {
  display: table-cell;
  white-space: nowrap;
}

.ordersTable td.actions > * {
  margin-right: 0.5rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 1.25rem 0.5rem;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  flex: 1;
}

.chip {
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  cursor: pointer;
  color: var(--muted-foreground);
  background: var(--muted);
  border: 1px solid transparent;
}

.chip[aria-pressed='true'] {
  color: var(--primary);
  border-color: var(--primary);
}

.toolbar .control {
  height: 2.25rem;
}

.counter,
.noResults {
  padding: 0 1.25rem 0.75rem;
  font-size: 0.75rem;
  color: var(--muted-foreground);
}

.noResults {
  padding: 1.5rem 1.25rem;
  text-align: center;
}

.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 2rem 1.5rem;
  text-align: center;
  color: var(--muted-foreground);
}

.skeleton {
  width: 100%;
  height: 2.5rem;
  border-radius: 0.5rem;
  background: var(--muted);
  animation: pulse 1.2s ease-in-out infinite;
}

@keyframes pulse {
  50% {
    opacity: 0.45;
  }
}

.undo {
  position: fixed;
  left: 50%;
  bottom: 1.5rem;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  font-size: 0.875rem;
  background: var(--card, var(--background));
  box-shadow: 0 0 0 1px var(--border), 0 10px 30px rgb(0 0 0 / 0.3);
  z-index: 50;
}

.actions .control {
  height: 2.25rem;
  min-width: 0;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 3rem 1.5rem;
  text-align: center;
  color: var(--muted-foreground);
}

@media (max-width: 900px) {
  .ordersTable thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  .ordersTable,
  .ordersTable tbody,
  .ordersTable tr,
  .ordersTable td {
    display: block;
    width: 100%;
  }

  .ordersTable tbody tr {
    padding: 0.5rem 0;
  }

  .ordersTable td {
    padding: 0.25rem 1.25rem;
  }

  .ordersTable td::before {
    content: attr(data-label);
    display: block;
    margin-bottom: 0.125rem;
    font-family: var(--font-mono);
    font-size: 0.625rem;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--muted-foreground);
  }

  .ordersTable td.actions {
    display: flex;
    flex-wrap: wrap;
  }

  .ordersTable td.actions::before {
    width: 100%;
  }

  .actions .control {
    width: auto;
    flex: 1;
    min-width: 8rem;
  }
}
</style>
