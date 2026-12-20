import { ApiError } from '@/utils/errors'
import type { MenuService } from '../contracts'
import { scopeToTenant } from './collection'
import { categoriesCol, productsCol } from './db'

const cats = (t: string) => scopeToTenant(categoriesCol(), t)
const prods = (t: string) => scopeToTenant(productsCol(), t)

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

// TODO(agent-2): menu-admin — validações (preço >= 0, min <= max nos grupos), reordenação, imagens.
export function createMenuMock(): MenuService {
  return {
    async listCategories(tenantId) {
      return (await cats(tenantId).list()).sort((a, b) => a.order - b.order)
    },

    async saveCategory(tenantId, category) {
      const c = cats(tenantId)
      if (category.id && (await c.get(category.id))) return c.update(category.id, category)
      return c.insert(category)
    },

    async deleteCategory(tenantId, id) {
      const inUse = (await prods(tenantId).list((p) => p.categoryId === id)).length > 0
      if (inUse) throw new ApiError('A categoria possui produtos.', 409, 'CONFLICT')
      await cats(tenantId).remove(id)
    },

    async listProducts(tenantId, filter) {
      const q = filter?.search ? norm(filter.search) : ''
      const list = await prods(tenantId).list(
        (p) =>
          (!filter?.categoryId || p.categoryId === filter.categoryId) &&
          (!filter?.onlyAvailable || p.available) &&
          (!q || norm(p.name).includes(q) || norm(p.description).includes(q)),
      )
      return list.sort((a, b) => a.order - b.order)
    },

    async getProduct(tenantId, id) {
      return (await prods(tenantId).get(id)) ?? null
    },

    async saveProduct(tenantId, product) {
      const p = prods(tenantId)
      if (product.id && (await p.get(product.id))) return p.update(product.id, product)
      return p.insert(product)
    },

    deleteProduct: (tenantId, id) => prods(tenantId).remove(id),

    setProductAvailability: (tenantId, id, available) => prods(tenantId).update(id, { available }),

    async uploadImage(_tenantId, file) {
      // Mock: embute como data URL. TODO(agent-2): limitar tamanho/redimensionar (localStorage tem ~5MB).
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new ApiError('Falha ao ler a imagem.', 400, 'VALIDATION'))
        reader.readAsDataURL(file)
      })
    },

    subscribe(tenantId, cb) {
      const a = productsCol().subscribe((e) => e.item.tenantId === tenantId && cb())
      const b = categoriesCol().subscribe((e) => e.item.tenantId === tenantId && cb())
      return () => {
        a()
        b()
      }
    },
  }
}
