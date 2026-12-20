import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Category, Product } from '@/domain'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'
import { clone, duplicateProduct, reorder, type ProductDraft } from '../logic'

export type Deleted = { kind: 'product'; item: Product } | { kind: 'category'; item: Category }

export const useMenuAdminStore = defineStore('menuAdmin', () => {
  const categories = ref<Category[]>([])
  const products = ref<Product[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const lastDeleted = ref<Deleted | null>(null)
  let off: (() => void) | null = null

  const tenantId = () => {
    const id = useSessionStore().tenantId
    if (!id) throw new Error('Sessão sem loja.')
    return id
  }

  const productsByCategory = computed(() => {
    const map = new Map<string, Product[]>()
    for (const p of products.value) map.set(p.categoryId, [...(map.get(p.categoryId) ?? []), p])
    return map
  })

  async function fetchAll(silent = false) {
    if (!silent) loading.value = true
    error.value = null
    try {
      const t = tenantId()
      const [c, p] = await Promise.all([
        services.menu.listCategories(t),
        services.menu.listProducts(t),
      ])
      categories.value = c
      products.value = p
    } catch (e) {
      error.value = errorMessage(e)
    } finally {
      loading.value = false
    }
  }

  async function load() {
    await fetchAll()
    off?.()
    try {
      off = services.menu.subscribe(tenantId(), () => void fetchAll(true))
    } catch {
      off = null
    }
  }

  function dispose() {
    off?.()
    off = null
  }

  async function saveProduct(draft: ProductDraft) {
    const saved = await services.menu.saveProduct(tenantId(), clone(draft))
    await fetchAll(true)
    return saved
  }

  async function saveCategory(draft: Omit<Category, 'tenantId' | 'id'> & { id?: string }) {
    const saved = await services.menu.saveCategory(tenantId(), clone(draft))
    await fetchAll(true)
    return saved
  }

  async function toggleAvailability(p: Product) {
    const prev = p.available
    p.available = !prev // otimista
    try {
      await services.menu.setProductAvailability(tenantId(), p.id, !prev)
    } catch (e) {
      p.available = prev
      throw e
    }
  }

  async function removeProduct(p: Product) {
    await services.menu.deleteProduct(tenantId(), p.id)
    lastDeleted.value = { kind: 'product', item: clone(p) }
    await fetchAll(true)
  }

  async function removeCategory(c: Category) {
    await services.menu.deleteCategory(tenantId(), c.id) // falha (409) se houver produtos
    lastDeleted.value = { kind: 'category', item: clone(c) }
    await fetchAll(true)
  }

  async function undoDelete() {
    const d = lastDeleted.value
    if (!d) return
    if (d.kind === 'product') {
      const { tenantId: _t, ...rest } = d.item
      await services.menu.saveProduct(tenantId(), clone(rest))
    } else {
      const { tenantId: _t, ...rest } = d.item
      await services.menu.saveCategory(tenantId(), clone(rest))
    }
    lastDeleted.value = null
    await fetchAll(true)
  }

  function clearDeleted() {
    lastDeleted.value = null
  }

  async function duplicate(p: Product) {
    const siblings = products.value.filter((x) => x.categoryId === p.categoryId)
    return saveProduct(duplicateProduct(p, siblings.length + 1))
  }

  async function moveProduct(p: Product, delta: -1 | 1) {
    const siblings = products.value.filter((x) => x.categoryId === p.categoryId)
    const next = reorder(siblings, p.id, delta)
    await persistOrder(siblings, next, (x) => services.menu.saveProduct(tenantId(), clone(x)))
  }

  async function moveCategory(c: Category, delta: -1 | 1) {
    const next = reorder(categories.value, c.id, delta)
    await persistOrder(categories.value, next, (x) =>
      services.menu.saveCategory(tenantId(), clone(x)),
    )
  }

  async function persistOrder<T extends { id: string; order: number }>(
    before: T[],
    after: T[],
    save: (x: T) => Promise<unknown>,
  ) {
    const old = new Map(before.map((x) => [x.id, x.order]))
    const changed = after.filter((x) => old.get(x.id) !== x.order)
    await Promise.all(changed.map(save))
    await fetchAll(true)
  }

  async function setCategoryActive(c: Category, active: boolean) {
    await saveCategory({ ...c, active })
  }

  return {
    categories,
    products,
    loading,
    error,
    lastDeleted,
    productsByCategory,
    load,
    dispose,
    fetchAll,
    saveProduct,
    saveCategory,
    toggleAvailability,
    removeProduct,
    removeCategory,
    undoDelete,
    clearDeleted,
    duplicate,
    moveProduct,
    moveCategory,
    setCategoryActive,
  }
})
