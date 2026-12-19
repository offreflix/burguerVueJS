import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/services/api'
import { useMessageStore } from './message'

export const useIngredientsStore = defineStore('ingredients', () => {
  const breads = ref([])
  const meats = ref([])
  const optionals = ref([])
  const status = ref([])

  async function fetchIngredients() {
    try {
      const data = await api.getIngredients()
      breads.value = data.breads
      meats.value = data.meats
      optionals.value = data.optionals
    } catch (e) {
      useMessageStore().show(e.message)
    }
  }

  async function fetchStatus() {
    try {
      status.value = await api.getStatus()
    } catch (e) {
      useMessageStore().show(e.message)
    }
  }

  return { breads, meats, optionals, status, fetchIngredients, fetchStatus }
})
