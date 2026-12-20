import type { Cents, Promotion } from '@/domain'

/**
 * Motor puro de promoções (sem estado). Os tipos vivem em `@/domain/promotion`; a persistência é o
 * `PromotionService`. A vitrine chama `applyPromotions` ao calcular o carrinho (o backend real
 * DEVE reaplicar as mesmas regras). Cupom: ver regra em `@/domain/promotion` (acumulativo).
 */
export type { Promotion } from '@/domain'

export interface PromoLine {
  productId: string
  unitPriceCents: Cents
  quantity: number
}

export interface AppliedPromotion {
  promotionId: string
  name: string
  discountCents: Cents
}

export function applyPromotions(lines: PromoLine[], promos: Promotion[]): AppliedPromotion[] {
  const left = new Map<string, { price: number; qty: number }>()
  for (const l of lines) {
    const cur = left.get(l.productId)
    if (cur) cur.qty += l.quantity
    else left.set(l.productId, { price: l.unitPriceCents, qty: l.quantity })
  }
  const applied: AppliedPromotion[] = []

  for (const p of promos) {
    if (!p.active) continue
    if (p.kind === 'buy_x_pay_y') {
      if (p.buy < 2 || p.pay < 1 || p.pay >= p.buy) continue
      // Unidades elegíveis, das mais baratas às mais caras: as mais baratas do grupo saem de graça.
      const units: { id: string; price: number }[] = []
      for (const id of p.productIds) {
        const e = left.get(id)
        for (let i = 0; e && i < e.qty; i++) units.push({ id, price: e.price })
      }
      const groups = Math.floor(units.length / p.buy)
      if (!groups) continue
      units.sort((a, b) => b.price - a.price)
      const used = units.slice(0, groups * p.buy)
      let discount = 0
      for (let g = 0; g < groups; g++)
        for (const u of used.slice(g * p.buy + p.pay, (g + 1) * p.buy)) discount += u.price
      for (const u of used) left.get(u.id)!.qty -= 1
      if (discount > 0) applied.push({ promotionId: p.id, name: p.name, discountCents: discount })
    } else if (p.kind === 'combo') {
      if (!p.productIds.length) continue
      const sets = Math.min(...p.productIds.map((id) => left.get(id)?.qty ?? 0))
      if (sets <= 0) continue
      const regular = p.productIds.reduce((s, id) => s + left.get(id)!.price, 0)
      const saving = (regular - p.comboPriceCents) * sets
      if (saving <= 0) continue
      for (const id of p.productIds) left.get(id)!.qty -= sets
      applied.push({ promotionId: p.id, name: p.name, discountCents: saving })
    }
  }
  return applied
}

export const totalPromoDiscount = (a: AppliedPromotion[]): Cents =>
  a.reduce((s, x) => s + x.discountCents, 0)

/** Linhas do carrinho -> entrada do motor (preço unitário já com opções). */
export function cartToPromoLines(
  items: {
    productId: string
    unitPriceCents: number
    quantity: number
    options: { priceCents: number }[]
  }[],
): PromoLine[] {
  return items.map((i) => ({
    productId: i.productId,
    quantity: i.quantity,
    unitPriceCents: i.unitPriceCents + i.options.reduce((s, o) => s + o.priceCents, 0),
  }))
}
