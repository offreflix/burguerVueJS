import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useMessageStore = defineStore('message', () => {
  const text = ref('')
  let timer = null

  function show(msg, duration = 3000) {
    clearTimeout(timer)
    text.value = msg
    timer = setTimeout(() => (text.value = ''), duration)
  }

  return { text, show }
})
