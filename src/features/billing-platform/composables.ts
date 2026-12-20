import { computed, ref } from 'vue'
import { useSessionStore } from '@/stores/session'
import { STORAGE_PREFIX } from '@/services/mock/collection'

const IMPERSONATE_KEY = `${STORAGE_PREFIX}impersonate`

function readImpersonated(): string | null {
  try {
    return localStorage.getItem(IMPERSONATE_KEY)
  } catch {
    return null
  }
}

const impersonatedId = ref<string | null>(readImpersonated())

/** MOCK de "entrar como loja" (superadmin). Backend real: token de impersonação com auditoria. */
export function useImpersonation() {
  function start(tenantId: string) {
    impersonatedId.value = tenantId
    try {
      localStorage.setItem(IMPERSONATE_KEY, tenantId)
    } catch {
      /* storage indisponível: vale só nesta aba */
    }
  }
  function stop() {
    impersonatedId.value = null
    try {
      localStorage.removeItem(IMPERSONATE_KEY)
    } catch {
      /* noop */
    }
  }
  return { impersonatedId, start, stop, active: computed(() => !!impersonatedId.value) }
}

/**
 * Loja "efetiva" do painel: a da sessão (dono/equipe) ou, para superadmin, a loja impersonada.
 * Outras features podem usar este composable no lugar de `session.tenantId`.
 */
export function useEffectiveTenantId() {
  const session = useSessionStore()
  return computed(() => {
    if (session.tenantId) return session.tenantId
    return session.role === 'superadmin' ? impersonatedId.value : null
  })
}

/** Reinicia o estado compartilhado (testes). */
export function resetImpersonationState() {
  impersonatedId.value = readImpersonated()
}
