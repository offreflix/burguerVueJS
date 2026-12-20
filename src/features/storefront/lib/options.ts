import type { Product, SelectedOption } from '@/domain'

/** groupId -> ids das opções escolhidas. */
export type Selection = Record<string, string[]>

/** Erros por grupo (vazio = válido). */
export function validateSelection(product: Product, selection: Selection): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const g of product.optionGroups) {
    const n = (selection[g.id] ?? []).length
    if (n < g.min) {
      errors[g.id] =
        g.min === 1
          ? `Escolha uma opção em "${g.name}".`
          : `Escolha ao menos ${g.min} em "${g.name}".`
    } else if (n > g.max) {
      errors[g.id] = `Escolha no máximo ${g.max} em "${g.name}".`
    }
  }
  return errors
}

export function buildOptions(product: Product, selection: Selection): SelectedOption[] {
  const out: SelectedOption[] = []
  for (const g of product.optionGroups) {
    for (const id of selection[g.id] ?? []) {
      const o = g.options.find((x) => x.id === id && x.available)
      if (o) out.push({ groupId: g.id, optionId: o.id, name: o.name, priceCents: o.priceCents })
    }
  }
  return out
}

/** Seleção inicial: pré-seleciona a 1ª opção disponível de grupos obrigatórios de escolha única. */
export function initialSelection(product: Product): Selection {
  const sel: Selection = {}
  for (const g of product.optionGroups) {
    const first = g.options.find((o) => o.available)
    sel[g.id] = g.min >= 1 && g.max === 1 && first ? [first.id] : []
  }
  return sel
}
