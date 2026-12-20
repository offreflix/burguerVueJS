import type { CartItem } from './cart'
import type { Cents } from './common'
import type { OrderTotals } from './order'

/** Total de uma linha: (preço base + opções) x quantidade. */
export function itemTotal(item: Pick<CartItem, 'unitPriceCents' | 'quantity' | 'options'>): Cents {
  const extras = item.options.reduce((sum, o) => sum + o.priceCents, 0)
  return (item.unitPriceCents + extras) * item.quantity
}

export function subtotal(
  items: Pick<CartItem, 'unitPriceCents' | 'quantity' | 'options'>[],
): Cents {
  return items.reduce((sum, i) => sum + itemTotal(i), 0)
}

export function computeTotals(
  items: Pick<CartItem, 'unitPriceCents' | 'quantity' | 'options'>[],
  deliveryFeeCents = 0,
  discountCents = 0,
): OrderTotals {
  const sub = subtotal(items)
  const discount = Math.min(Math.max(0, Math.round(discountCents)), sub)
  return {
    subtotalCents: sub,
    deliveryFeeCents,
    discountCents: discount,
    totalCents: sub - discount + deliveryFeeCents,
  }
}
