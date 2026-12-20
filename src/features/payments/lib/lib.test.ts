import { describe, expect, it } from 'vitest'
import type { Payment } from '@/domain'
import {
  buildMockCardToken,
  detectBrand,
  luhnValid,
  maskCardNumber,
  maskExpiry,
  validateCvv,
  validateExpiry,
} from './card'
import { changeAmount, validateChangeFor } from './cash'
import { fakeQrPath } from './fakeQr'
import { summarizeDay } from './summary'

describe('cartão', () => {
  it('Luhn e bandeira', () => {
    expect(luhnValid('4111 1111 1111 1111')).toBe(true)
    expect(luhnValid('4111 1111 1111 1112')).toBe(false)
    expect(detectBrand('4111')).toBe('visa')
    expect(detectBrand('5555')).toBe('mastercard')
    expect(detectBrand('3782')).toBe('amex')
  })
  it('máscaras e validações', () => {
    expect(maskCardNumber('4111111111111111')).toBe('4111 1111 1111 1111')
    expect(maskExpiry('1230')).toBe('12/30')
    expect(validateExpiry('01/20')).toBe('Cartão vencido.')
    expect(validateExpiry('12/99')).toBeNull()
    expect(validateExpiry('13/30')).toBe('Mês inválido.')
    expect(validateCvv('12', 'visa')).toBeTruthy()
    expect(validateCvv('123', 'visa')).toBeNull()
  })
  it('token não contém o número completo', () => {
    const t = buildMockCardToken('visa', '4111 1111 1111 1111')
    expect(t).toBe('tok_mock_visa_1111')
  })
})

describe('dinheiro', () => {
  it('troco', () => {
    expect(validateChangeFor(undefined, 5000)).toBeNull()
    expect(validateChangeFor(4000, 5000)).toMatch(/maior ou igual/)
    expect(validateChangeFor(10000, 5000)).toBeNull()
    expect(changeAmount(10000, 5000)).toBe(5000)
  })
})

describe('QR fake e resumo', () => {
  it('determinístico', () => {
    expect(fakeQrPath('a').d).toBe(fakeQrPath('a').d)
    expect(fakeQrPath('a').d).not.toBe(fakeQrPath('b').d)
  })
  it('resumo do dia', () => {
    const iso = new Date().toISOString()
    const mk = (status: Payment['status'], amountCents: number): Payment => ({
      id: status + amountCents,
      tenantId: 't',
      orderId: 'o',
      method: 'pix',
      status,
      amountCents,
      createdAt: iso,
      paidAt: status === 'paid' ? iso : undefined,
      refundedAt: status === 'refunded' ? iso : undefined,
    })
    const day = iso.slice(0, 10)
    const s = summarizeDay([mk('paid', 1000), mk('pending', 500), mk('refunded', 700)], day)
    expect(s).toMatchObject({ count: 3, paidCents: 1000, pending: 1, refundedCents: 700 })
  })
})
