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
                        <option value="">Selecione</option>
                        <option v-for="s in status" :key="s.id" :value="s.type" :selected="burger.status == s.type">
                            {{ s.type }}
                        </option>
                    </select>
                    <button class="deleteBtn" @click="deleteBurger(burger.id)">
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import Message from './Message.vue'

const burgers = ref(null)
const status = ref([])
const msg = ref('')

async function getStatus() {
  const req = await fetch('http://localhost:3000/status')
  status.value = await req.json()
}

async function getRequests() {
  const req = await fetch('http://localhost:3000/burgers')
  burgers.value = await req.json()
  getStatus()
}

async function deleteBurger(id) {
  await fetch(`http://localhost:3000/burgers/${id}`, { method: 'DELETE' })
  msg.value = 'Pedido removido com sucesso'
  setTimeout(() => (msg.value = ''), 3000)
  getRequests()
}

async function updateBurger(event, id) {
  const req = await fetch(`http://localhost:3000/burgers/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: event.target.value }),
  })
  const res = await req.json()
  msg.value = `O pedido N.º${res.id} foi atualizado para ${res.status}`
  setTimeout(() => (msg.value = ''), 1500)
}

onMounted(getRequests)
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
