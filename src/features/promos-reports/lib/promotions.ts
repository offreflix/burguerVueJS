import type { Cents } from '@/domain'

/**
 * Promoções declarativas (puras, sem estado). Persistência/UI ficam para a fase do backend:
 * basta armazenar `Promotion[]` por loja e chamar `applyPromotions` no cálculo do carrinho
 * (o backend deve reaplicar as mesmas regras).
 */
export type Promotion =
  | {
      id: string
      kind: 'buy_x_pay_y'
      name: string
      /** Produtos elegíveis. */
      productIds: string[]
      /** Leve `buy`, pague `pay` (ex.: leve 3 pague 2). */
      buy: number
      pay: number
      active: boolean
    }
  | {
      id: string
      kind: 'combo'
      name: string
      /** Todos os produtos precisam estar no carrinho (1 unidade de cada por combo). */
      productIds: string[]
      /** Preço fechado do combo em centavos. */
      comboPriceCents: Cents
      active: boolean
    }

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
