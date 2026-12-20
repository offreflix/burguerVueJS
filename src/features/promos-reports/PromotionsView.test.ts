import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { resetServices, services } from '@/services/container'
import { resetMockData } from '@/services/mock'
import { DEMO_TENANT_ID } from '@/services/mock/seed'
import { useSessionStore } from '@/stores/session'
import PromotionsView from './PromotionsView.vue'
import { blankPromotionForm, formToPromotionDraft } from './lib/promotionForm'

describe('formToPromotionDraft', () => {
  it('valida regras e converte para centavos', () => {
    const f = { ...blankPromotionForm(), name: 'X', productIds: ['a'] }
    expect(formToPromotionDraft({ ...f, buy: '2', pay: '2' })).toHaveProperty('errors.pay')
    expect(formToPromotionDraft({ ...f, name: '' })).toHaveProperty('errors.name')
    expect(formToPromotionDraft({ ...f, productIds: [] })).toHaveProperty('errors.productIds')
    expect(
      formToPromotionDraft({ ...f, kind: 'combo', comboPrice: '42,90', productIds: ['a', 'b'] }),
    ).toMatchObject({ kind: 'combo', comboPriceCents: 4290 })
    expect(
      formToPromotionDraft({ ...f, kind: 'combo', comboPrice: '', productIds: ['a', 'b'] }),
    ).toHaveProperty('errors.comboPrice')
  })
})

describe('PromotionsView', () => {
  beforeEach(async () => {
    resetMockData()
    localStorage.clear()
    const pinia = createPinia()
    setActivePinia(pinia)
  })
  afterEach(() => resetServices())

  async function mountView() {
    const pinia = createPinia()
    setActivePinia(pinia)
    const session = useSessionStore()
    await services.auth.signIn({ email: 'owner@burguerstation.test', password: 'demo123' })
    await session.init()
    const w = mount(PromotionsView, { global: { plugins: [pinia] }, attachTo: document.body })
    await flushPromises()
    await flushPromises()
    return w
  }

  it('lista, pausa, cria com validação e exclui', async () => {
    const w = await mountView()
    expect(w.text()).toContain('Leve 3, pague 2 em hambúrgueres')
    expect(w.text()).toContain('Pausada')

    // pausar a primeira ativa
    const pause = w.findAll('button').find((b) => b.text() === 'Pausar')!
    await pause.trigger('click')
    await flushPromises()
    expect((await services.promotions.listActive(DEMO_TENANT_ID)).length).toBe(1)

    // criar: validação vazia
    await w
      .findAll('button')
      .find((b) => b.text() === 'Nova promoção')!
      .trigger('click')
    await flushPromises()
    const form = document.body.querySelector('#promotionForm') as HTMLFormElement
    form.dispatchEvent(new Event('submit', { cancelable: true }))
    await flushPromises()
    expect(document.body.textContent).toContain('Informe o nome da promoção.')

    // preenche e salva
    const name = document.body.querySelector('#promotionForm input') as HTMLInputElement
    name.value = 'Promo teste'
    name.dispatchEvent(new Event('input'))
    const box = document.body.querySelector(
      '#promotionForm input[type=checkbox]',
    ) as HTMLInputElement
    box.click()
    await flushPromises()
    form.dispatchEvent(new Event('submit', { cancelable: true }))
    await flushPromises()
    await flushPromises()
    expect(
      (await services.promotions.list(DEMO_TENANT_ID)).some((p) => p.name === 'Promo teste'),
    ).toBe(true)

    // excluir
    const before = (await services.promotions.list(DEMO_TENANT_ID)).length
    await w.find('button[aria-label^="Excluir promoção"]').trigger('click')
    await flushPromises()
    const confirm = Array.from(document.body.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Excluir' && !b.getAttribute('aria-label'),
    )!
    confirm.click()
    await flushPromises()
    await flushPromises()
    expect((await services.promotions.list(DEMO_TENANT_ID)).length).toBe(before - 1)
    w.unmount()
  })
})
