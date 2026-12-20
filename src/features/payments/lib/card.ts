/** Utilidades de cartão (DEMO). Nunca persista número completo/CVV: guarde só bandeira + últimos 4. */

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'elo' | 'hipercard' | 'unknown'

export const CARD_BRAND_LABEL: Record<CardBrand, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  elo: 'Elo',
  hipercard: 'Hipercard',
  unknown: 'Cartão',
}

export const onlyDigits = (v: string) => v.replace(/\D/g, '')

export function detectBrand(number: string): CardBrand {
  const n = onlyDigits(number)
  if (/^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/.test(n))
    return 'elo'
  if (/^(606282|3841)/.test(n)) return 'hipercard'
  if (/^3[47]/.test(n)) return 'amex'
  if (/^4/.test(n)) return 'visa'
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'mastercard'
  return 'unknown'
}

export function luhnValid(number: string): boolean {
  const n = onlyDigits(number)
  if (n.length < 12) return false
  let sum = 0
  let double = false
  for (let i = n.length - 1; i >= 0; i--) {
    let d = Number(n[i])
    if (double) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    double = !double
  }
  return sum % 10 === 0
}

/** "4111111111111111" -> "4111 1111 1111 1111" (Amex: 4-6-5). */
export function maskCardNumber(value: string): string {
  const d = onlyDigits(value).slice(0, 19)
  if (detectBrand(d) === 'amex') {
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ')
  }
  return (d.match(/.{1,4}/g) ?? []).join(' ')
}

/** "1230" -> "12/30" */
export function maskExpiry(value: string): string {
  const d = onlyDigits(value).slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

export function validateNumber(value: string): string | null {
  const n = onlyDigits(value)
  if (!n) return 'Informe o número do cartão.'
  if (!luhnValid(n)) return 'Número de cartão inválido.'
  return null
}

export function validateExpiry(value: string, now = new Date()): string | null {
  const m = /^(\d{2})\/(\d{2})$/.exec(value)
  if (!m) return 'Use o formato MM/AA.'
  const month = Number(m[1])
  const year = 2000 + Number(m[2])
  if (month < 1 || month > 12) return 'Mês inválido.'
  const endOfMonth = new Date(year, month, 0, 23, 59, 59)
  if (endOfMonth < now) return 'Cartão vencido.'
  return null
}

export function validateCvv(value: string, brand: CardBrand): string | null {
  const len = brand === 'amex' ? 4 : 3
  return onlyDigits(value).length === len ? null : `CVV deve ter ${len} dígitos.`
}

/**
 * Token FAKE do mock: `tok_mock_<bandeira>_<last4>`. No backend real o token vem do SDK do gateway
 * (Mercado Pago/Stripe) e o número nunca passa pelo nosso código. Cartões terminados em 0002 são recusados no mock.
 */
export function buildMockCardToken(brand: CardBrand, number: string): string {
  return `tok_mock_${brand}_${onlyDigits(number).slice(-4)}`
}

export function parseMockCardToken(token?: string): { brand: CardBrand; last4: string } | null {
  const m = /^tok_mock_([a-z]+)_(\d{4})$/.exec(token ?? '')
  return m ? { brand: m[1] as CardBrand, last4: m[2]! } : null
}
