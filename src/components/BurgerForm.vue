<template>
    <div>
        <Message :msg="msg" v-show="msg" />
        <div>
            <form class="burgerForm" @submit.prevent="createBurger">
                <div class="inputContainer">
                    <label for="name">Nome do Cliente:</label>
                    <input type="text" id="name" name="name" v-model="name" placeholder="Digite o seu nome">
                </div>
                <div class="inputContainer">
                    <label for="bread">Escolha o pão:</label>
                    <select name="bread" id="bread" v-model="bread">
                        <option value=""> Selecione o seu pão</option>
                        <option v-for="bread in breads" :key="bread.id" :value="bread.type">{{ bread.type }}</option>
                    </select>
                </div>
                <div class="inputContainer">
                    <label for="meat">Escolha o tipo de carne:</label>
                    <select name="meat" id="meat" v-model="meat">
                        <option value=""> Selecione sua carne</option>
                        <option v-for="meat in meats" :key="meat.id" :value="meat.type">{{ meat.type }}</option>
                    </select>
                </div>
                <div class="inputContainer optionalContainer">
                    <label class="optionalTitle" for="optional">Escolha os opcionais:</label>
                    <div class="checkboxContainer" v-for="optional in optionalsData" :key="optional.id">
                        <input type="checkbox" name="optional" v-model="optionals" :value="optional.type">
                        <span>{{ optional.type }}</span>
                    </div>
                </div>
                <p v-if="error" class="formError" role="alert">{{ error }}</p>
                <div class="inputContainer">
                    <input type="submit" class="submitBtn" value="Criar meu burger!">
                </div>
            </form>
        </div>
    </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import Message from './Message.vue'
import { useIngredientsStore } from '@/stores/ingredients'
import { useBurgersStore } from '@/stores/burgers'
import { useMessageStore } from '@/stores/message'

const ingredients = useIngredientsStore()
const { breads, meats, optionals: optionalsData } = storeToRefs(ingredients)
const burgers = useBurgersStore()
const { text: msg } = storeToRefs(useMessageStore())

const name = ref('')
const bread = ref('')
const meat = ref('')
const optionals = ref([])

const error = ref('')

async function createBurger() {
  if (!name.value.trim() || !bread.value || !meat.value) {
    error.value = 'Preencha o nome, o pão e a carne.'
    return
  }
  error.value = ''
  const ok = await burgers.createBurger({
    name: name.value.trim(),
    meat: meat.value,
    bread: bread.value,
    optionals: [...optionals.value],
  })
  if (ok) {
    name.value = ''
    meat.value = ''
    bread.value = ''
    optionals.value = []
  }
}

onMounted(ingredients.fetchIngredients)
</script>
<style scoped>
.burgerForm {
    max-width: 400px;
    margin: 0 auto;
}

.inputContainer {
    display: flex;
    flex-direction: column;
    margin-bottom: 20px;
}

label {
    font-weight: bold;
    margin-bottom: 15px;
    color: #222;
    ;
    padding: 5px 10px;
    border-left: 4px solid #fcba03;
}

input,
select {
    padding: 5px 10px;
    width: 300px;
}

.formError {
    color: #842029;
    background-color: #f8d7da;
    border: 1px solid #f5c2c7;
    border-radius: 5px;
    padding: 8px 10px;
    margin-bottom: 20px;
}

.optionalContainer {
    flex-direction: row;
    flex-wrap: wrap;
}

.optionalTitle {
    width: 100%;
}

.checkboxContainer {
    display: flex;
    align-items: flex-start;
    width: 50%;
    margin-bottom: 20px;
}

.checkboxContainer span,
.checkboxContainer input {
    width: auto;
}

.checkboxContainer span {
    margin-left: 6px;
    font-weight: bold;
}

.submitBtn {
    background-color: #222;
    color: #fcba03;
    font-weight: bold;
    border: 2px solid #222;
    padding: 10px;
    font-size: 16px;
    margin: 0 auto;
    cursor: pointer;
    transition: .5s;
}

.submitBtn:hover {
    background-color: transparent;
    color: #222;
}
</style>