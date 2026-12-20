import { ApiError } from '@/utils/errors'
import { slugify } from '@/utils/format'
import type { TenantService } from '../contracts'
import { delay } from './collection'
import { tenantsCol } from './db'
import { PLAN_FREE } from './seed'

// TODO(agent-10): launch — onboarding de lojas, slug reservado, domínio próprio.
export function createTenantMock(): TenantService {
  return {
    async getBySlug(slug) {
      return (await tenantsCol().list((t) => t.slug === slug.toLowerCase()))[0] ?? null
    },
    async getById(id) {
      return (await tenantsCol().get(id)) ?? null
    },
    list: () => tenantsCol().list(),

    async create(input) {
      const slug = slugify(input.slug)
      if (!slug) throw new ApiError('Endereço da loja inválido.', 400, 'VALIDATION')
      if (!(await this.isSlugAvailable(slug))) {
        throw new ApiError('Este endereço já está em uso.', 409, 'CONFLICT')
      }
      return tenantsCol().insert({
        name: input.name,
        slug,
        logo: input.logo,
        theme: input.theme ?? { primary: 'oklch(0.457 0.24 277.023)' },
        hours: input.hours ?? [],
        planId: input.planId ?? PLAN_FREE,
        status: 'trial',
        contact: input.contact ?? {},
        createdAt: new Date().toISOString(),
      })
    },

    async update(id, patch) {
      if (patch.slug) {
        const taken =
          (await tenantsCol().list((t) => t.slug === patch.slug && t.id !== id)).length > 0
        if (taken) throw new ApiError('Este endereço já está em uso.', 409, 'CONFLICT')
      }
      return tenantsCol().update(id, patch)
    },

    setStatus: (id, status) => tenantsCol().update(id, { status }),

    async isSlugAvailable(slug) {
      const s = slugify(slug)
      const taken = tenantsCol()
        .readAll()
        .some((t) => t.slug === s)
      return delay(!!s && !taken)
    },
  }
}
