import type { Address } from '@/domain'
import { isValidCEP, isValidPhone, onlyDigits } from '@/utils/validation'

export interface CustomerForm {
  name: string
  phone: string
}

export function validateCustomer(c: CustomerForm): Record<string, string> {
  const e: Record<string, string> = {}
  if (c.name.trim().length < 2) e.name = 'Informe seu nome.'
  if (!isValidPhone(c.phone)) e.phone = 'Informe um telefone válido com DDD.'
  return e
}

export function validateAddress(a: Partial<Address>): Record<string, string> {
  const e: Record<string, string> = {}
  if (!a.zip || !isValidCEP(a.zip)) e.zip = 'CEP inválido.'
  if (!a.street?.trim()) e.street = 'Informe a rua.'
  if (!a.number?.trim()) e.number = 'Informe o número.'
  if (!a.neighborhood?.trim()) e.neighborhood = 'Informe o bairro.'
  if (!a.city?.trim()) e.city = 'Informe a cidade.'
  if (!a.state || a.state.trim().length !== 2) e.state = 'UF com 2 letras.'
  return e
}

export function normalizeAddress(a: Partial<Address>): Address {
  return {
    zip: onlyDigits(a.zip ?? ''),
    street: (a.street ?? '').trim(),
    number: (a.number ?? '').trim(),
    complement: a.complement?.trim() || undefined,
    neighborhood: (a.neighborhood ?? '').trim(),
    city: (a.city ?? '').trim(),
    state: (a.state ?? '').trim().toUpperCase(),
  }
}

/** Cópia profunda sem proxies reativos do Vue (o mock usa `structuredClone`, que não clona proxies). */
export function plain<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T)
}
