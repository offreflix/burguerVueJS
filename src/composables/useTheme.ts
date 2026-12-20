import { ref } from 'vue'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'burguer:theme'
const THEME_COLORS: Record<Theme, string> = { light: '#ffffff', dark: '#171717' }

const isDark = ref(document.documentElement.classList.contains('dark'))

function readSaved(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

function save(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    /* armazenamento indisponível: ignora */
  }
}

function updateMeta(theme: Theme) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.appendChild(meta)
  }
  meta.content = THEME_COLORS[theme]
}

function apply(theme: Theme) {
  isDark.value = theme === 'dark'
  document.documentElement.classList.toggle('dark', isDark.value)
  updateMeta(theme)
}

export function initTheme() {
  const mq = matchMedia('(prefers-color-scheme: dark)')
  const system = (): Theme => (mq.matches ? 'dark' : 'light')
  apply(readSaved() ?? system())
  mq.addEventListener('change', () => {
    if (!readSaved()) apply(system())
  })
}

export function useTheme() {
  function toggle() {
    const next: Theme = isDark.value ? 'light' : 'dark'
    save(next)
    apply(next)
  }
  return { isDark, toggle }
}
