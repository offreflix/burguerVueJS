import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/services/api'
import { useMessageStore } from './message'

export const useBurgersStore = defineStore('burgers', () => {
  const burgers = ref([])
  const loading = ref(false)
  const message = useMessageStore()

  async function fetchBurgers() {
    loading.value = true
    try {
      burgers.value = await api.getBurgers()
    } catch (e) {
      message.show(e.message)
    } finally {
      loading.value = false
    }
  }

  async function createBurger(data) {
    try {
      const res = await api.createBurger({ ...data, status: 'Solicitado' })
      message.show(`Pedido N.º${res.id} realizado com sucesso`)
      return true
    } catch (e) {
      message.show(e.message)
      return false
    }
  }

  async function updateStatus(id, status) {
    try {
      const res = await api.updateBurgerStatus(id, status)
      const i = burgers.value.findIndex((b) => b.id === id)
      if (i !== -1) burgers.value[i] = res
      message.show(`O pedido N.º${res.id} foi atualizado para ${res.status}`, 1500)
    } catch (e) {
      message.show(e.message)
    }
  }

  async function removeBurger(id) {
    try {
      await api.deleteBurger(id)
      burgers.value = burgers.value.filter((b) => b.id !== id)
      message.show('Pedido removido com sucesso')
    } catch (e) {
      message.show(e.message)
    }
  }

  return { burgers, loading, fetchBurgers, createBurger, updateStatus, removeBurger }
})
