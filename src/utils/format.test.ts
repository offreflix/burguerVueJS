import { describe, expect, it } from 'vitest'
import { computeTotals, itemTotal } from '@/domain'
import { formatBRL, formatDate, parseBRLToCents, slugify, toDateKey } from './format'
import {
  formatCEP,
  formatCPF,
  formatPhone,
  isValidCEP,
  isValidCPF,
  isValidPhone,
} from './validation'
import { uuid } from './uuid'

describe('format', () => {
  it('formatBRL usa centavos', () => {
    expect(formatBRL(1990)).toBe('R$ 19,90')
    expect(formatBRL(0)).toBe('R$ 0,00')
    expect(formatBRL(123456)).toBe('R$ 1.234,56')
  })
  it('parseBRLToCents', () => {
    expect(parseBRLToCents('R$ 19,90')).toBe(1990)
    expect(parseBRLToCents('1.234,56')).toBe(123456)
    expect(parseBRLToCents('19.9')).toBe(1990)
    expect(parseBRLToCents('abc')).toBeNaN()
  })
  it('datas e slug', () => {
    expect(formatDate('2026-01-31T12:00:00')).toBe('31/01/2026')
    expect(formatDate('lixo')).toBe('—')
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(slugify('Lanches do Zé!')).toBe('lanches-do-ze')
  })
  it('uuid v4', () => {
    expect(uuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})

describe('validation', () => {
  it('CPF', () => {
    expect(isValidCPF('529.982.247-25')).toBe(true)
    expect(isValidCPF('111.111.111-11')).toBe(false)
    expect(isValidCPF('529.982.247-24')).toBe(false)
  })
  it('telefone e CEP', () => {
    expect(isValidPhone('(11) 98888-7777')).toBe(true)
    expect(isValidPhone('(11) 3888-7777')).toBe(true)
    expect(isValidPhone('123')).toBe(false)
    expect(isValidCEP('01310-100')).toBe(true)
    expect(isValidCEP('0131')).toBe(false)
  })
  it('máscaras', () => {
    expect(formatCPF('52998224725')).toBe('529.982.247-25')
    expect(formatPhone('11988887777')).toBe('(11) 98888-7777')
    expect(formatCEP('01310100')).toBe('01310-100')
  })
})

describe('pricing', () => {
  it('totais em centavos', () => {
    const items = [
      {
        unitPriceCents: 1000,
        quantity: 2,
        options: [{ groupId: 'g', optionId: 'o', name: 'x', priceCents: 250 }],
      },
    ]
    expect(itemTotal(items[0]!)).toBe(2500)
    expect(computeTotals(items, 500, 300)).toEqual({
      subtotalCents: 2500,
      deliveryFeeCents: 500,
      discountCents: 300,
      totalCents: 2700,
    })
    expect(computeTotals(items, 0, 99999).discountCents).toBe(2500)
  })
})
