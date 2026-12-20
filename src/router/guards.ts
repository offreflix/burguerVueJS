import type { Router } from 'vue-router'
import type { Role } from '@/domain'
import { services } from '@/services/container'

/** Papéis exigidos por padrão quando a rota usa um layout protegido e não declara `meta.roles`. */
const LAYOUT_DEFAULT_ROLES: Partial<Record<string, Role[]>> = {
  admin: ['owner', 'staff', 'superadmin'],
  platform: ['superadmin'],
}

/**
 * Guards globais:
 *  1. Vitrine (`meta.layout = 'store'`): `:slug` precisa existir, senão cai em not-found.
 *  2. `meta.roles` (ou padrão do layout): exige sessão e papel permitido.
 * Sem sessão -> `/login?redirect=...` (rota fornecida pela feature `auth`).
 */
export function installGuards(router: Router) {
  router.beforeEach(async (to) => {
    if (to.meta.layout === 'store' && typeof to.params.slug === 'string') {
      try {
        const tenant = await services.tenants.getBySlug(to.params.slug)
        if (!tenant)
          return {
            name: 'not-found',
            params: { pathMatch: to.path.split('/').slice(1) },
            replace: true,
          }
      } catch {
        return true // backend indisponível: deixa a página tratar o erro
      }
    }

    const roles = to.meta.roles ?? LAYOUT_DEFAULT_ROLES[to.meta.layout ?? '']
    if (!roles) return true

    let session
    try {
      session = await services.auth.getSession()
    } catch {
      session = null
    }
    if (!session) return { path: '/login', query: { redirect: to.fullPath } }
    if (!roles.includes(session.user.role)) return { name: 'forbidden' }
    return true
  })
}
