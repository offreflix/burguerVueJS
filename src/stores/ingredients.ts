import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/services/api'
import { ingredients as catalogIngredients, status as catalogStatus } from '@/data/seed'
import type { Ingredient, StatusOption } from '@/types'
import { errorMessage } from '@/utils/errors'
import { useMessageStore } from './message'

export const useIngredientsStore = defineStore('ingredients', () => {
  const breads = ref<Ingredient[]>([...catalogIngredients.breads])
  const meats = ref<Ingredient[]>([...catalogIngredients.meats])
  const optionals = ref<Ingredient[]>([...catalogIngredients.optionals])
  const status = ref<StatusOption[]>([...catalogStatus])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchIngredients() {
    loading.value = true
    error.value = null
    try {
      const data = await api.getIngredients()
      breads.value = data.breads
      meats.value = data.meats
      optionals.value = data.optionals
    } catch (e) {
      error.value = errorMessage(e)
      useMessageStore().show(error.value)
    } finally {
      loading.value = false
    }
  }

  async function fetchStatus() {
    loading.value = true
    error.value = null
    try {
      status.value = await api.getStatus()
    } catch (e) {
      error.value = errorMessage(e)
      useMessageStore().show(error.value)
    } finally {
      loading.value = false
    }
  }

  return { breads, meats, optionals, status, loading, error, fetchIngredients, fetchStatus }
})
