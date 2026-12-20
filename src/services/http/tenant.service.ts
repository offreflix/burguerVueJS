import type { TenantService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createTenantHttp(_client?: HttpClient): TenantService {
  return notImplementedService<TenantService>({
    getBySlug: 'GET /tenants/by-slug/:slug (público)',
    getById: 'GET /tenants/:id',
    list: 'GET /tenants (superadmin)',
    create: 'POST /tenants',
    update: 'PATCH /tenants/:id',
    setStatus: 'PATCH /tenants/:id/status (superadmin)',
    isSlugAvailable: 'GET /tenants/slug-available?slug=',
  })
}
