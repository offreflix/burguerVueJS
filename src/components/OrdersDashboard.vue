<template>
  <div class="burgerTable">
    <AppMessage v-show="msg" :msg="msg" />
    <div v-if="burgers.length === 0" class="empty card">
      <span class="eyebrow">Sem pedidos</span>
      <p>Nenhum pedido por aqui ainda.</p>
      <router-link to="/" class="btn">Montar um burger</router-link>
    </div>
    <div v-else class="card enter">
      <div class="card-accent" aria-hidden="true"></div>
      <div class="burgerTableHeading" aria-hidden="true">
        <div class="orderId">#</div>
        <div>Cliente</div>
        <div>Pão</div>
        <div>Carne</div>
        <div>Opcionais</div>
        <div>Status</div>
        <div>Ações</div>
      </div>
      <div class="burgerTableRows">
        <div v-for="burger in burgers" :key="burger.id" class="burgerTableRow">
          <div class="orderNumber" data-label="#">{{ burger.id }}</div>
          <div class="name" data-label="Cliente">{{ burger.name }}</div>
          <div data-label="Pão">{{ burger.bread }}</div>
          <div data-label="Carne">{{ burger.meat }}</div>
          <div data-label="Opcionais">
            <ul class="optionalList">
              <li v-for="(optional, index) in burger.optionals" :key="index">
                {{ optional }}
              </li>
            </ul>
          </div>
          <div data-label="Status">
            <span class="badge" :data-status="burger.status">{{ burger.status }}</span>
          </div>
          <div class="actions" data-label="Ações">
            <select
              name="status"
              class="status control"
              :aria-label="`Status do pedido ${burger.id}`"
              @change="updateBurger($event, burger.id)"
            >
              <option
                v-for="s in status"
                :key="s.id"
                :value="s.type"
                :selected="burger.status == s.type"
              >
                {{ s.type }}
              </option>
            </select>
            <button class="btn btn-destructive deleteBtn" @click="cancelBurger(burger)">
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import type { Burger } from '@/types'
import AppMessage from './AppMessage.vue'
import { useIngredientsStore } from '@/stores/ingredients'
import { useBurgersStore } from '@/stores/burgers'
import { useMessageStore } from '@/stores/message'

const { status } = storeToRefs(useIngredientsStore())
const ingredients = useIngredientsStore()
const store = useBurgersStore()
const { burgers } = storeToRefs(store)
const { text: msg } = storeToRefs(useMessageStore())

function updateBurger(event: Event, id: number) {
  const value = (event.target as HTMLSelectElement).value
  if (!value) return
  store.updateStatus(id, value)
}

function cancelBurger(burger: Burger) {
  if (window.confirm(`Cancelar o pedido N.º${burger.id} de ${burger.name}?`)) {
    store.removeBurger(burger.id)
  }
}

onMounted(() => {
  store.fetchBurgers()
  ingredients.fetchStatus()
})
</script>

<style scoped>
.burgerTable {
  max-width: 72rem;
  margin: 0 auto;
}

.burgerTableHeading,
.burgerTableRow {
  display: grid;
  grid-template-columns: 3rem 1.3fr 1.2fr 0.9fr 1.5fr 7.5rem 15rem;
  align-items: center;
  gap: 1rem;
  padding: 0.875rem 1.25rem;
}

.burgerTableHeading {
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: 500;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted-foreground);
  border-bottom: 1px solid color-mix(in oklch, var(--border) 80%, transparent);
}

.burgerTableRow {
  font-size: 0.875rem;
  border-bottom: 1px solid color-mix(in oklch, var(--border) 50%, transparent);
  transition: background-color 0.2s ease-out;
}

.burgerTableRow:last-child {
  border-bottom: 0;
}

.burgerTableRow:hover {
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
  .burgerTableHeading {
    display: none;
  }

  .burgerTableRow {
    grid-template-columns: 1fr;
    gap: 0.5rem;
    padding: 1rem 1.25rem;
  }

  .burgerTableRow > div::before {
    content: attr(data-label);
    display: block;
    margin-bottom: 0.125rem;
    font-family: var(--font-mono);
    font-size: 0.625rem;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--muted-foreground);
  }

  .actions {
    flex-wrap: wrap;
  }

  .actions::before {
    width: 100%;
  }

  .actions .control {
    width: auto;
    flex: 1;
    min-width: 8rem;
  }
}
</style>
