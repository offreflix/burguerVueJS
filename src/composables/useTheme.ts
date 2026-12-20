import { ref } from 'vue'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'burguer:theme'
const isDark = ref(document.documentElement.classList.contains('dark'))

function apply(theme: Theme) {
  isDark.value = theme === 'dark'
  document.documentElement.classList.toggle('dark', isDark.value)
}

export function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEY) as Theme | null
  apply(saved ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
}

export function useTheme() {
  function toggle() {
    const next: Theme = isDark.value ? 'light' : 'dark'
    localStorage.setItem(STORAGE_KEY, next)
    apply(next)
  }
  return { isDark, toggle }
}
