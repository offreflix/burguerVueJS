<template>
    <div class="burgerTable">
        <Message :msg="msg" v-show="msg" />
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
            <div class="burgerTableRow" v-for="burger in burgers" :key="burger.id">
                <div class="orderNumber">{{ burger.id }}</div>
                <div>{{ burger.name }}</div>
                <div>{{ burger.bread }}</div>
                <div>{{ burger.meat }}</div>
                <div>
                    <ul>
                        <li v-for="(optional, index) in burger.optionals" :key="index">
                            {{ optional }}
                        </li>
                    </ul>
                </div>
                <div>
                    <select name="status" class="status" @change="updateBurger($event, burger.id)">
                        <option v-for="s in status" :key="s.id" :value="s.type" :selected="burger.status == s.type">
                            {{ s.type }}
                        </option>
                    </select>
                    <button class="deleteBtn" @click="cancelBurger(burger)">
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>
<script setup>
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import Message from './Message.vue'
import { useIngredientsStore } from '@/stores/ingredients'
import { useBurgersStore } from '@/stores/burgers'
import { useMessageStore } from '@/stores/message'

const { status } = storeToRefs(useIngredientsStore())
const ingredients = useIngredientsStore()
const store = useBurgersStore()
const { burgers } = storeToRefs(store)
const { text: msg } = storeToRefs(useMessageStore())

function updateBurger(event, id) {
  const value = event.target.value
  if (!value) return
  store.updateStatus(id, value)
}

function cancelBurger(burger) {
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
</style>
