import type { MenuService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createMenuHttp(_client?: HttpClient): MenuService {
  return notImplementedService<MenuService>({
    listCategories: 'GET /tenants/:tenantId/categories',
    saveCategory: 'POST|PUT /tenants/:tenantId/categories[/:id]',
    deleteCategory: 'DELETE /tenants/:tenantId/categories/:id',
    listProducts: 'GET /tenants/:tenantId/products?categoryId=&onlyAvailable=&search=',
    getProduct: 'GET /tenants/:tenantId/products/:id',
    saveProduct: 'POST|PUT /tenants/:tenantId/products[/:id]',
    deleteProduct: 'DELETE /tenants/:tenantId/products/:id',
    setProductAvailability: 'PATCH /tenants/:tenantId/products/:id/availability',
    uploadImage: 'POST /tenants/:tenantId/uploads (multipart -> URL do storage/CDN)',
    subscribe: 'SSE/WebSocket /tenants/:tenantId/menu/stream (ou Supabase Realtime)',
  })
}
