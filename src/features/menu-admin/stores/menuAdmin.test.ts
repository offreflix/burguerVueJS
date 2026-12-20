import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { resetServices } from '@/services/container'
import { resetMockData } from '@/services/mock'
import { DEMO_TENANT_ID } from '@/services/mock/seed'
import { useSessionStore } from '@/stores/session'
import { emptyProduct } from '../logic'
import { useMenuAdminStore } from './menuAdmin'

beforeEach(() => {
  resetMockData()
  setActivePinia(createPinia())
  useSessionStore().session = { user: { tenantId: DEMO_TENANT_ID } } as never
})
afterEach(() => resetServices())

describe('useMenuAdminStore', () => {
  it('carrega o seed (>= 12 produtos)', async () => {
    const s = useMenuAdminStore()
    await s.load()
    s.dispose()
    expect(s.products.length).toBeGreaterThanOrEqual(12)
    expect(s.categories.length).toBeGreaterThan(2)
  })

  it('exclui e desfaz a exclusão preservando o id', async () => {
    const s = useMenuAdminStore()
    await s.load()
    s.dispose()
    const p = s.products.find((x) => x.id === 'prod-fries')!
    await s.removeProduct(p)
    expect(s.products.some((x) => x.id === 'prod-fries')).toBe(false)
    await s.undoDelete()
    expect(s.products.some((x) => x.id === 'prod-fries')).toBe(true)
  })

  it('duplica, alterna disponibilidade e reordena', async () => {
    const s = useMenuAdminStore()
    await s.load()
    s.dispose()
    const before = s.products.length
    await s.duplicate(s.products.find((x) => x.id === 'prod-classic')!)
    expect(s.products).toHaveLength(before + 1)
    await s.toggleAvailability(s.products.find((x) => x.id === 'prod-bacon')!)
    expect(s.products.find((x) => x.id === 'prod-bacon')!.available).toBe(false)
    await s.moveProduct(
      s.products.find((x) => x.id === 'prod-bacon')!,
      -1,
    )
    const burgers = s.products
      .filter((x) => x.categoryId === 'cat-burgers')
      .sort((a, b) => a.order - b.order)
    expect(burgers[0]!.id).toBe('prod-bacon')
  })

  it('rejeita produto inválido e categoria com produtos', async () => {
    const s = useMenuAdminStore()
    await s.load()
    s.dispose()
    await expect(s.saveProduct({ ...emptyProduct('cat-burgers'), name: '' })).rejects.toBeTruthy()
    await expect(
      s.removeCategory(s.categories.find((c) => c.id === 'cat-burgers')!),
    ).rejects.toMatchObject({ code: 'CONFLICT' })
  })
})
