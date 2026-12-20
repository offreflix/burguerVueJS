import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Role, Session, SignUpInput, Tenant } from '@/domain'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'

const MAX_TIMEOUT = 2 ** 31 - 1
const ACTIVE_KEY = 'burguer:auth:activeTenant'

/**
 * Conta/sessão (ações de login, cadastro, logout, expiração) + loja ativa do superadmin.
 * A sessão em si vive em `useSessionStore` (núcleo); aqui só orquestramos.
 */
export const useAuthAccountStore = defineStore('authAccount', () => {
  const sessionStore = useSessionStore()
  const expired = ref(false)
  const activeTenantId = ref<string | null>(readActive())
  const tenants = ref<Tenant[]>([])
  let timer: ReturnType<typeof setTimeout> | null = null

  function readActive(): string | null {
    try {
      return sessionStorage.getItem(ACTIVE_KEY)
    } catch {
      return null
    }
  }

  /** Loja em foco: a do usuário; superadmin escolhe uma. */
  const tenantId = computed(() =>
    sessionStore.user?.role === 'superadmin'
      ? activeTenantId.value
      : (sessionStore.user?.tenantId ?? null),
  )
  const needsTenantPick = computed(
    () => sessionStore.user?.role === 'superadmin' && !activeTenantId.value,
  )

  function stopExpiryWatch() {
    if (timer) clearTimeout(timer)
    timer = null
  }

  /** Agenda logout automático quando a sessão expirar (mock: 7 dias). */
  function startExpiryWatch() {
    stopExpiryWatch()
    const exp = sessionStore.session?.expiresAt
    if (!exp) return
    const ms = new Date(exp).getTime() - Date.now()
    timer = setTimeout(
      () => {
        if (ms > MAX_TIMEOUT) return startExpiryWatch()
        void expire()
      },
      Math.min(Math.max(ms, 0), MAX_TIMEOUT),
    )
  }

  async function expire() {
    stopExpiryWatch()
    expired.value = true
    await services.auth.signOut()
    sessionStore.session = null
  }

  function adopt(session: Session) {
    sessionStore.session = session
    expired.value = false
    startExpiryWatch()
    return session
  }

  async function signIn(email: string, password: string) {
    return adopt(await services.auth.signIn({ email, password }))
  }

  async function signUp(input: SignUpInput) {
    return adopt(await services.auth.signUp(input))
  }

  async function signOut() {
    stopExpiryWatch()
    await sessionStore.signOut()
    setActiveTenant(null)
  }

  function setActiveTenant(id: string | null) {
    activeTenantId.value = id
    try {
      if (id) sessionStorage.setItem(ACTIVE_KEY, id)
      else sessionStorage.removeItem(ACTIVE_KEY)
    } catch {
      /* ignora */
    }
  }

  async function loadTenants() {
    if (sessionStore.user?.role !== 'superadmin') return
    tenants.value = await services.tenants.list()
    if (activeTenantId.value && !tenants.value.some((t) => t.id === activeTenantId.value))
      setActiveTenant(null)
  }

  function can(...roles: Role[]) {
    const r = sessionStore.role
    return !!r && roles.includes(r)
  }

  return {
    expired,
    activeTenantId,
    tenants,
    tenantId,
    needsTenantPick,
    signIn,
    signUp,
    signOut,
    startExpiryWatch,
    stopExpiryWatch,
    setActiveTenant,
    loadTenants,
    can,
  }
})
