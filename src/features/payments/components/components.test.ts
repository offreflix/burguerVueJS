import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { Payment } from '@/domain'
import CardForm from './CardForm.vue'
import PixPayment from './PixPayment.vue'

describe('CardForm', () => {
  it('bloqueia número inválido e emite só token/last4', async () => {
    const w = mount(CardForm)
    const [num, exp, cvv] = w.findAll('input')
    await num!.setValue('4111 1111 1111 1112')
    await exp!.setValue('1230')
    await cvv!.setValue('123')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toBeUndefined()
    expect(w.text()).toContain('Número de cartão inválido')
    await num!.setValue('4111111111111111')
    await w.find('form').trigger('submit')
    const [payload] = w.emitted('submit')![0] as unknown as [Record<string, string>]
    expect(payload).toEqual({ cardToken: 'tok_mock_visa_1111', brand: 'visa', last4: '1111' })
    expect(JSON.stringify(payload)).not.toContain('4111111111111111')
  })
})

describe('PixPayment', () => {
  const payment: Payment = {
    id: 'p1',
    tenantId: 't',
    orderId: 'o',
    method: 'pix',
    status: 'pending',
    amountCents: 5000,
    pix: { copyPaste: '000MOCK', expiresAt: new Date(Date.now() + 60000).toISOString() },
    createdAt: new Date().toISOString(),
  }
  it('mostra contador e botões de simulação só se permitido', () => {
    const on = mount(PixPayment, { props: { payment, secondsLeft: 75, canSimulate: true } })
    expect(on.text()).toContain('01:15')
    expect(on.text()).toContain('Simular pagamento aprovado')
    const off = mount(PixPayment, { props: { payment, secondsLeft: 75, canSimulate: false } })
    expect(off.text()).not.toContain('Simular')
  })
})
