import type { DateRange, ReportSummary } from '@/domain'
import { toDateKey } from '@/utils/format'

/** Escapa um campo CSV; também neutraliza injeção de fórmula (=, +, -, @) do Excel. */
export function csvCell(value: string | number): string {
  let s = String(value)
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(rows: (string | number)[][]): string {
  return rows.map((r) => r.map(csvCell).join(';')).join('\r\n')
}

const reais = (cents: number) => (cents / 100).toFixed(2).replace('.', ',')

/** CSV do relatório (separador `;` e vírgula decimal, abre direto no Excel pt-BR). */
export function reportToCsv(s: ReportSummary, range: DateRange): string {
  const rows: (string | number)[][] = [
    ['Relatório de vendas'],
    ['Período', toDateKey(range.from), toDateKey(range.to)],
    [],
    ['Resumo'],
    ['Pedidos', s.ordersCount],
    ['Faturamento (R$)', reais(s.revenueCents)],
    ['Ticket médio (R$)', reais(s.avgTicketCents)],
    ['Cancelamentos', s.cancelledCount],
    [],
    ['Dia', 'Pedidos', 'Faturamento (R$)'],
    ...s.byDay.map((d) => [d.date, d.orders, reais(d.revenueCents)]),
    [],
    ['Hora', 'Pedidos', 'Faturamento (R$)'],
    ...(s.byHour ?? [])
      .filter((h) => h.orders > 0)
      .map((h) => [h.hour, h.orders, reais(h.revenueCents)]),
    [],
    ['Produto', 'Quantidade', 'Faturamento (R$)'],
    ...s.topProducts.map((p) => [p.name, p.quantity, reais(p.revenueCents)]),
    [],
    ['Forma de pagamento', 'Pedidos', 'Faturamento (R$)'],
    ...Object.entries(s.byPaymentMethod).map(([m, n]) => [
      m,
      n ?? 0,
      reais(s.revenueByPaymentMethod?.[m as keyof typeof s.byPaymentMethod] ?? 0),
    ]),
    [],
    ['Tipo', 'Pedidos', 'Faturamento (R$)'],
    ...Object.entries(s.byDeliveryType ?? {}).map(([t, v]) => [
      t === 'delivery' ? 'Delivery' : 'Retirada',
      v?.orders ?? 0,
      reais(v?.revenueCents ?? 0),
    ]),
    [],
    ['Cupom', 'Usos', 'Desconto concedido (R$)'],
    ...(s.topCoupons ?? []).map((c) => [c.code, c.uses, reais(c.discountCents)]),
  ]
  return toCsv(rows)
}

/** Dispara o download via Blob (BOM UTF-8 para acentos no Excel). */
export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
