import type { Payment } from '@/domain'
import { toDateKey } from '@/utils/format'

export interface DaySummary {
  count: number
  paidCents: number
  pending: number
  refundedCents: number
}

/** Resumo de um dia (chave `YYYY-MM-DD` local). Reembolso conta no dia em que ocorreu. */
export function summarizeDay(payments: Payment[], dayKey: string): DaySummary {
  const s: DaySummary = { count: 0, paidCents: 0, pending: 0, refundedCents: 0 }
  for (const p of payments) {
    if (toDateKey(p.createdAt) === dayKey) {
      s.count++
      if (p.status === 'pending') s.pending++
    }
    if (p.status === 'paid' && p.paidAt && toDateKey(p.paidAt) === dayKey)
      s.paidCents += p.amountCents
    if (p.status === 'refunded' && p.refundedAt && toDateKey(p.refundedAt) === dayKey)
      s.refundedCents += p.amountCents
  }
  return s
}
