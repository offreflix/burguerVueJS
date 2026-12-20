import type { BillingPaymentMethod } from '@/domain'

function luhn(digits: string): boolean {
  let sum = 0
  let alt = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i])
    if (alt) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    alt = !alt
  }
  return sum % 10 === 0
}

/** Valida (Luhn) e devolve só o necessário; o número completo é descartado pelo chamador. */
export function parseCard(input: string): { digits: string; last4: string } | null {
  const digits = input.replace(/\D/g, '')
  if (digits.length < 13 || digits.length > 19 || !luhn(digits)) return null
  return { digits, last4: digits.slice(-4) }
}

export function detectBrand(digits: string): BillingPaymentMethod['brand'] {
  if (/^4/.test(digits)) return 'visa'
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'mastercard'
  if (/^3[47]/.test(digits)) return 'amex'
  if (/^(636368|438935|504175|451416|636297|5067|4576|4011)/.test(digits)) return 'elo'
  return 'other'
}

/** `MM/AAAA` (ou `MM/AA`) ainda não vencido. */
export function parseExpiry(
  input: string,
  now = new Date(),
): { month: number; year: number } | null {
  const m = /^(\d{1,2})\s*\/\s*(\d{2}|\d{4})$/.exec(input.trim())
  if (!m) return null
  const month = Number(m[1])
  let year = Number(m[2])
  if (year < 100) year += 2000
  if (month < 1 || month > 12) return null
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1))
    return null
  return { month, year }
}
