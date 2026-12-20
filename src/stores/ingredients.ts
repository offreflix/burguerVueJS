import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/services/api'
import type { Ingredient, Status } from '@/types'
import { useMessageStore } from './message'

export const useIngredientsStore = defineStore('ingredients', () => {
  const breads = ref<Ingredient[]>([])
  const meats = ref<Ingredient[]>([])
  const optionals = ref<Ingredient[]>([])
  const status = ref<Status[]>([])

  async function fetchIngredients() {
    try {
      const data = await api.getIngredients()
      breads.value = data.breads
      meats.value = data.meats
      optionals.value = data.optionals
    } catch (e) {
      useMessageStore().show(e instanceof Error ? e.message : 'Erro inesperado.')
    }
  }

  async function fetchStatus() {
    try {
      status.value = await api.getStatus()
    } catch (e) {
      useMessageStore().show(e instanceof Error ? e.message : 'Erro inesperado.')
    }
  }

  return { breads, meats, optionals, status, fetchIngredients, fetchStatus }
})
