import { formatBRL } from '@/utils/format'

/** Valida "troco para": vazio (sem troco) ou >= total. Retorna mensagem de erro ou null. */
export function validateChangeFor(
  changeForCents: number | undefined,
  totalCents: number,
): string | null {
  if (changeForCents === undefined || changeForCents === 0) return null
  if (changeForCents < totalCents)
    return `O valor deve ser maior ou igual ao total (${formatBRL(totalCents)}).`
  if (changeForCents > totalCents * 20 + 100_000) return 'Valor muito alto para troco.'
  return null
}

export const changeAmount = (changeForCents: number | undefined, totalCents: number) =>
  changeForCents && changeForCents >= totalCents ? changeForCents - totalCents : 0
