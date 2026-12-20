<template>
  <div>
    <AppMessage v-show="msg" :msg="msg" />
    <form class="burgerForm card enter" @submit.prevent="createBurger">
      <div class="card-accent" aria-hidden="true"></div>
      <div class="field">
        <label for="name">Nome do cliente</label>
        <input
          id="name"
          v-model="name"
          class="control"
          type="text"
          name="name"
          placeholder="Digite o seu nome"
        />
      </div>
      <div class="row">
        <div class="field">
          <label for="bread">Pão</label>
          <select id="bread" v-model="bread" class="control" name="bread">
            <option value="">Selecione o seu pão</option>
            <option v-for="item in breads" :key="item.id" :value="item.type">
              {{ item.type }}
            </option>
          </select>
        </div>
        <div class="field">
          <label for="meat">Carne</label>
          <select id="meat" v-model="meat" class="control" name="meat">
            <option value="">Selecione sua carne</option>
            <option v-for="item in meats" :key="item.id" :value="item.type">
              {{ item.type }}
            </option>
          </select>
        </div>
      </div>
      <fieldset class="field optionals">
        <legend class="field-label">Opcionais</legend>
        <div class="chips">
          <label v-for="optional in optionalsData" :key="optional.id" class="chip">
            <input v-model="optionals" type="checkbox" name="optional" :value="optional.type" />
            <span>{{ optional.type }}</span>
          </label>
        </div>
      </fieldset>
      <p v-if="error" class="formError" role="alert">{{ error }}</p>
      <input type="submit" class="btn btn-lg submitBtn" value="Criar meu burger!" />
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import AppMessage from './AppMessage.vue'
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
const optionals = ref<string[]>([])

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
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  max-width: 40rem;
  padding: 1.75rem;
  margin: 0 auto;
}

.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.optionals {
  border: 0;
  min-width: 0;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.chip {
  position: relative;
  display: inline-flex;
}

.chip input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.chip span {
  display: inline-flex;
  align-items: center;
  height: 2rem;
  padding: 0 0.875rem;
  border: 1px solid var(--input);
  border-radius: 9999px;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--muted-foreground);
  background: color-mix(in oklch, var(--input) 30%, transparent);
  transition:
    color 0.2s ease-out,
    background-color 0.2s ease-out,
    border-color 0.2s ease-out;
}

.chip:hover span {
  color: var(--foreground);
}

.chip input:checked + span {
  color: var(--primary);
  border-color: color-mix(in oklch, var(--primary) 45%, transparent);
  background: color-mix(in oklch, var(--primary) 14%, transparent);
}

.chip input:focus-visible + span {
  box-shadow: 0 0 0 3px color-mix(in oklch, var(--ring) 50%, transparent);
}

.formError {
  padding: 0.625rem 0.875rem;
  border-radius: 0.75rem;
  font-size: 0.875rem;
  color: var(--destructive);
  background: color-mix(in oklch, var(--destructive) 10%, transparent);
  box-shadow: 0 0 0 1px color-mix(in oklch, var(--destructive) 30%, transparent);
}

.submitBtn {
  width: 100%;
  border: 1px solid transparent;
}

@media (max-width: 560px) {
  .row {
    grid-template-columns: 1fr;
  }

  .burgerForm {
    padding: 1.25rem;
  }
}
</style>
