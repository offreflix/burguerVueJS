<template>
  <div class="burgerTable">
    <AppMessage v-show="msg" :msg="msg" />
    <div>
      <div class="burgerTableHeading">
        <div class="orderId">#:</div>
        <div>Cliente:</div>
        <div>Pão:</div>
        <div>Carne:</div>
        <div>Opcionais:</div>
        <div>Ações:</div>
      </div>
    </div>
    <div class="burgerTableRows">
      <div v-for="burger in burgers" :key="burger.id" class="burgerTableRow">
        <div class="orderNumber" data-label="#">{{ burger.id }}</div>
        <div data-label="Cliente">{{ burger.name }}</div>
        <div data-label="Pão">{{ burger.bread }}</div>
        <div data-label="Carne">{{ burger.meat }}</div>
        <div data-label="Opcionais">
          <ul>
            <li v-for="(optional, index) in burger.optionals" :key="index">
              {{ optional }}
            </li>
          </ul>
        </div>
        <div class="actions" data-label="Ações">
          <select name="status" class="status" @change="updateBurger($event, burger.id)">
            <option
              v-for="s in status"
              :key="s.id"
              :value="s.type"
              :selected="burger.status == s.type"
            >
              {{ s.type }}
            </option>
          </select>
          <button class="deleteBtn" @click="cancelBurger(burger)">Cancelar</button>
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
  max-width: 1200px;
  margin: 0 auto;
}

.burgerTableHeading,
.burgerTableRows,
.burgerTableRow {
  display: flex;
  flex-wrap: wrap;
}

.burgerTableHeading {
  font-weight: bold;
  padding: 12px;
  border-bottom: 3px solid #333;
}

.burgerTableRow {
  width: 100%;
  padding: 12px;
  border-bottom: 1px solid #ccc;
}

.burgerTableHeading div,
.burgerTableRow div {
  width: 19%;
}

.burgerTableHeading .orderId,
.burgerTableRow .orderNumber {
  width: 5%;
}

select {
  padding: 12px 6px;
  margin-right: 12px;
}

.deleteBtn {
  background-color: #222;
  color: #fcba03;
  font-weight: bold;
  border: 2px solid #222;
  padding: 10px;
  font-size: 16px;
  margin: 0 auto;
  cursor: pointer;
  transition: 0.5s;
}

.deleteBtn:hover {
  background-color: transparent;
  color: #222;
}

@media (max-width: 700px) {
  .burgerTableHeading {
    display: none;
  }

  .burgerTableRow {
    flex-direction: column;
    gap: 8px;
    margin-bottom: 12px;
    border: 1px solid #ccc;
    border-radius: 6px;
  }

  .burgerTableRow div,
  .burgerTableRow .orderNumber {
    width: 100%;
  }

  .burgerTableRow div::before {
    content: attr(data-label) ': ';
    font-weight: bold;
  }

  .burgerTableRow .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .burgerTableRow .actions::before {
    width: 100%;
  }

  .burgerTableRow ul {
    margin-left: 20px;
  }

  select {
    margin-right: 0;
  }

  .deleteBtn {
    margin: 0;
  }
}
</style>
