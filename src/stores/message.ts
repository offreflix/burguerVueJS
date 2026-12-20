import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useMessageStore = defineStore('message', () => {
  const text = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined

  function show(msg: string, duration = 3000) {
    clearTimeout(timer)
    text.value = msg
    timer = setTimeout(() => (text.value = ''), duration)
  }

  return { text, show }
})
