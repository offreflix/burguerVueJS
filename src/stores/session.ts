import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Role, Session } from '@/domain'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'

/** Sessão do usuário (espelha `AuthService`, inclusive login/logout em outras abas). */
export const useSessionStore = defineStore('session', () => {
  const session = ref<Session | null>(null)
  const ready = ref(false)
  const error = ref<string | null>(null)
  let off: (() => void) | null = null

  const user = computed(() => session.value?.user ?? null)
  const role = computed<Role | null>(() => user.value?.role ?? null)
  const tenantId = computed(() => user.value?.tenantId ?? null)
  const isAuthenticated = computed(() => !!session.value)

  async function init() {
    try {
      session.value = await services.auth.getSession()
      off ??= services.auth.onSessionChange((s) => (session.value = s))
    } catch (e) {
      error.value = errorMessage(e)
    } finally {
      ready.value = true
    }
  }

  async function signOut() {
    await services.auth.signOut()
    session.value = null
  }

  return { session, ready, error, user, role, tenantId, isAuthenticated, init, signOut }
})
