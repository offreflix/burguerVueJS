import type { BusinessHours, Tenant } from '@/domain'

export interface OpenStatus {
  open: boolean
  /** Texto curto para o cliente (ex.: "Aberto até 23:00"). */
  label: string
  /** Motivo de bloqueio de pedido (somente quando fechado). */
  reason?: string
}

const DAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

function slotFor(hours: BusinessHours[], weekday: number): BusinessHours | undefined {
  const s = hours.find((h) => h.weekday === weekday)
  return s && !s.closed ? s : undefined
}

/** Calcula se a loja aceita pedidos agora (considera pausa, status e horários; suporta virada de dia). */
export function getOpenStatus(
  tenant: Pick<Tenant, 'hours' | 'paused' | 'status'>,
  now: Date = new Date(),
): OpenStatus {
  if (tenant.status === 'suspended' || tenant.status === 'closed') {
    return {
      open: false,
      label: 'Loja indisponível',
      reason: 'Esta loja não está recebendo pedidos.',
    }
  }
  if (tenant.paused) {
    return {
      open: false,
      label: 'Pedidos pausados',
      reason: 'A loja pausou os pedidos temporariamente.',
    }
  }
  // Modo demo: ignora o horário (mas respeita pausa/suspensão) para testar o checkout fora do expediente.
  if (import.meta.env.VITE_DEMO_ALWAYS_OPEN === 'true') {
    return { open: true, label: 'Aberto (modo demo)' }
  }
  const day = now.getDay()
  const minutes = now.getHours() * 60 + now.getMinutes()

  const today = slotFor(tenant.hours, day)
  if (today) {
    const o = toMinutes(today.open)
    const c = toMinutes(today.close)
    if (c > o && minutes >= o && minutes <= c) {
      return { open: true, label: `Aberto até ${today.close}` }
    }
    if (c <= o && minutes >= o) return { open: true, label: `Aberto até ${today.close}` }
  }
  // Turno de ontem que vira a madrugada.
  const yesterday = slotFor(tenant.hours, (day + 6) % 7)
  if (yesterday) {
    const o = toMinutes(yesterday.open)
    const c = toMinutes(yesterday.close)
    if (c <= o && minutes <= c) return { open: true, label: `Aberto até ${yesterday.close}` }
  }

  // Próxima abertura.
  if (today && minutes < toMinutes(today.open)) {
    return closed(`Abre hoje às ${today.open}`)
  }
  for (let i = 1; i <= 7; i++) {
    const s = slotFor(tenant.hours, (day + i) % 7)
    if (s) {
      const when = i === 1 ? 'amanhã' : DAYS[(day + i) % 7]!
      return closed(`Abre ${when} às ${s.open}`)
    }
  }
  return closed('Fechado')
}

function closed(label: string): OpenStatus {
  return { open: false, label: `Fechado · ${label}`, reason: `A loja está fechada. ${label}.` }
}

/** Linhas legíveis do horário semanal. */
export function describeHours(hours: BusinessHours[]): { day: string; text: string }[] {
  return [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const s = hours.find((h) => h.weekday === d)
    return {
      day: DAYS[d]!.replace(/^./, (c) => c.toUpperCase()),
      text: !s || s.closed ? 'Fechado' : `${s.open} – ${s.close}`,
    }
  })
}
