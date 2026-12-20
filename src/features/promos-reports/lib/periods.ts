import type { DailyStat, DateRange, HourStat, ReportSummary } from '@/domain'
import { toDateKey } from '@/utils/format'

export type PeriodPreset = 'today' | '7d' | '30d' | 'custom'

export const PERIOD_LABEL: Record<PeriodPreset, string> = {
  today: 'Hoje',
  '7d': 'Últimos 7 dias',
  '30d': 'Últimos 30 dias',
  custom: 'Personalizado',
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

/** `YYYY-MM-DD` -> Date local (ou `null` se inválido). */
export function parseDateKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) || toDateKey(d) !== key ? null : d
}

/** Converte o período escolhido em intervalo ISO. `custom` exige datas válidas e `from <= to`. */
export function resolveRange(
  preset: PeriodPreset,
  custom?: { from: string; to: string },
  now: Date = new Date(),
): DateRange | null {
  if (preset === 'today')
    return { from: startOfDay(now).toISOString(), to: endOfDay(now).toISOString() }
  if (preset === '7d' || preset === '30d') {
    const span = preset === '7d' ? 6 : 29
    return { from: startOfDay(addDays(now, -span)).toISOString(), to: endOfDay(now).toISOString() }
  }
  const a = custom ? parseDateKey(custom.from) : null
  const b = custom ? parseDateKey(custom.to) : null
  if (!a || !b || a > b) return null
  return { from: startOfDay(a).toISOString(), to: endOfDay(b).toISOString() }
}

/** Preenche com zero os dias sem pedidos (limitado a 366 dias) para o gráfico ficar contínuo. */
export function fillDays(byDay: DailyStat[], range: DateRange): DailyStat[] {
  const map = new Map(byDay.map((d) => [d.date, d]))
  const out: DailyStat[] = []
  let cur = startOfDay(new Date(range.from))
  const end = new Date(range.to)
  for (let i = 0; i < 366 && cur <= end; i++) {
    const key = toDateKey(cur)
    out.push(map.get(key) ?? { date: key, orders: 0, revenueCents: 0 })
    cur = addDays(cur, 1)
  }
  return out
}

/** Horas de pico: as `n` horas com mais pedidos (ignora horas sem pedido). */
export function peakHours(byHour: HourStat[] | undefined, n = 3): HourStat[] {
  return [...(byHour ?? [])]
    .filter((h) => h.orders > 0)
    .sort((a, b) => b.orders - a.orders || a.hour - b.hour)
    .slice(0, n)
}

export const hourLabel = (h: number) => `${String(h).padStart(2, '0')}h`

/** Variação percentual vs. período anterior (`null` quando não há base de comparação). */
export function deltaPercent(current: number, previous: number | undefined): number | null {
  if (previous === undefined || previous === 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

export function emptyIfNoOrders(s: ReportSummary | null): boolean {
  return !s || (s.ordersCount === 0 && s.cancelledCount === 0)
}
