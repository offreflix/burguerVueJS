import { ref, toRaw } from 'vue'
import { defineStore } from 'pinia'
import { api, STORAGE_KEY } from '@/services/api'
import { DEFAULT_STATUS } from '@/types'
import type { Burger, NewBurger, Status } from '@/types'
import { errorMessage } from '@/utils/errors'
import { useMessageStore } from './message'

export const useBurgersStore = defineStore('burgers', () => {
  const burgers = ref<Burger[]>([])
  const loading = ref(false)
  const submitting = ref(false)
  const error = ref<string | null>(null)
  const message = useMessageStore()

  function fail(e: unknown) {
    error.value = errorMessage(e)
    message.show(error.value)
  }

  /** Número de exibição do pedido (N.º). */
  function displayNumber(burger: Burger): number {
    return burger.number
  }

  async function fetchBurgers() {
    loading.value = true
    error.value = null
    try {
      burgers.value = await api.getBurgers()
    } catch (e) {
      fail(e)
    } finally {
      loading.value = false
    }
  }

  async function createBurger(data: NewBurger): Promise<boolean> {
    if (submitting.value) return false
    submitting.value = true
    error.value = null
    try {
      const res = await api.createBurger({ ...data, status: DEFAULT_STATUS })
      message.show(`Pedido N.º${res.number} realizado com sucesso`)
      return true
    } catch (e) {
      fail(e)
      return false
    } finally {
      submitting.value = false
    }
  }

  async function updateStatus(id: string, status: Status) {
    error.value = null
    try {
      const res = await api.updateBurgerStatus(id, status)
      const i = burgers.value.findIndex((b) => b.id === id)
      if (i !== -1) burgers.value[i] = res
      message.show(`O pedido N.º${res.number} foi atualizado para ${res.status}`, 1500)
    } catch (e) {
      fail(e)
    }
  }

  async function removeBurger(id: string) {
    error.value = null
    try {
      await api.deleteBurger(id)
      burgers.value = burgers.value.filter((b) => b.id !== id)
      message.show('Pedido removido com sucesso')
    } catch (e) {
      fail(e)
    }
  }

  async function restoreBurger(burger: Burger): Promise<boolean> {
    error.value = null
    try {
      const res = await api.restoreBurger({ ...toRaw(burger), optionals: [...burger.optionals] })
      if (!burgers.value.some((b) => b.id === res.id)) {
        burgers.value = [...burgers.value, res].sort((a, b) => a.number - b.number)
      }
      message.show(`Pedido N.º${res.number} restaurado`)
      return true
    } catch (e) {
      fail(e)
      return false
    }
  }

  // Sincroniza entre abas
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key === null || event.key === STORAGE_KEY) void fetchBurgers()
    })
  }

  return {
    burgers,
    loading,
    submitting,
    error,
    displayNumber,
    fetchBurgers,
    createBurger,
    updateStatus,
    removeBurger,
    restoreBurger,
  }
})
