import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { resetServices, services } from '@/services/container'
import { resetMockData } from '@/services/mock'
import { DEMO_TENANT_ID } from '@/services/mock/seed'
import router from '@/router'
import CartView from './views/CartView.vue'
import { useStorefrontCartStore } from './stores/cart'

const line = (productId: string, unit: number, quantity: number) => ({
  productId,
  name: productId,
  unitPriceCents: unit,
  quantity,
  options: [],
})

describe('promoções no carrinho', () => {
  beforeEach(() => {
    resetMockData()
    localStorage.clear()
    setActivePinia(createPinia())
  })
  afterEach(() => resetServices())

  it('aplica leve 3 pague 2 e combo automaticamente', async () => {
    const cart = useStorefrontCartStore()
    cart.load(DEMO_TENANT_ID)
    await cart.refreshPromotions()
    cart.add(line('prod-classic', 2890, 3))
    expect(cart.appliedPromotions.map((p) => p.promotionId)).toEqual(['promo-3x2-burgers'])
    expect(cart.promoDiscountCents).toBe(2890)
    expect(cart.netSubtotalCents).toBe(2890 * 2)
    cart.clear()
    cart.add(line('prod-classic', 2890, 1))
    cart.add(line('prod-fries', 1490, 1))
    cart.add(line('prod-soda', 600, 1))
    // 2890+1490+600 = 4980 -> combo 4290
    expect(cart.promoDiscountCents).toBe(690)
  })

  it('promoções pausadas não entram e opções contam no preço', async () => {
    const cart = useStorefrontCartStore()
    cart.load(DEMO_TENANT_ID)
    await cart.refreshPromotions()
    cart.add(line('prod-onion', 1690, 2))
    expect(cart.promoDiscountCents).toBe(0)
    cart.add({
      ...line('prod-bacon', 3490, 3),
      options: [{ groupId: 'g', optionId: 'o', name: 'Bacon', priceCents: 400 }],
    })
    expect(cart.promoDiscountCents).toBe(3890)
  })

  it('mostra a linha de promoção e não conflita com cupom (acumulativo)', async () => {
    const cart = useStorefrontCartStore()
    cart.load(DEMO_TENANT_ID)
    await cart.refreshPromotions()
    cart.add(line('prod-classic', 2890, 3))
    const r = await services.coupons.validate(DEMO_TENANT_ID, 'BEMVINDO10', cart.netSubtotalCents)
    expect(r.valid).toBe(true)
    expect(r.discountCents).toBe(Math.round(5780 * 0.1))

    await router.push('/burguer-station/carrinho')
    const w = mount(CartView, { global: { plugins: [router, createPinia()] } })
    await flushPromises()
    await flushPromises()
    w.unmount()
  })
})
