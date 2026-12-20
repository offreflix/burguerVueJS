import type { Coupon } from '@/domain'
import { formatBRL } from '@/utils/format'

export const discountLabel = (c: Coupon): string =>
  c.type === 'percent' ? `${c.value}%` : c.type === 'fixed' ? formatBRL(c.value) : 'Frete grátis'

const DAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

/** Resumo legível das restrições do cupom. */
export function restrictionsLabel(c: Coupon, categoryName: (id: string) => string): string[] {
  const out: string[] = []
  if (c.minOrderCents) out.push(`mín. ${formatBRL(c.minOrderCents)}`)
  if (c.perCustomerLimit) out.push(`${c.perCustomerLimit}x por cliente`)
  if (c.weekdays?.length)
    out.push(
      [...c.weekdays]
        .sort()
        .map((d) => DAYS[d])
        .join('/'),
    )
  if (c.startTime && c.endTime) out.push(`${c.startTime}–${c.endTime}`)
  if (c.categoryIds?.length) out.push(c.categoryIds.map(categoryName).join(', '))
  if (c.firstOrderOnly) out.push('1ª compra')
  return out
}
