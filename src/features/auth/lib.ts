import type { BusinessHours, Role, Tenant } from '@/domain'
import { isValidEmail } from '@/utils/validation'

/** Contas demo (senha única). Só existem no mock. */
export const DEMO_ACCOUNTS = [
  { label: 'Dono da loja', email: 'owner@burguerstation.test', role: 'owner' as Role },
  { label: 'Atendente', email: 'staff@burguerstation.test', role: 'staff' as Role },
  { label: 'Cliente', email: 'cliente@example.test', role: 'customer' as Role },
  { label: 'Superadmin', email: 'admin@burguer.test', role: 'superadmin' as Role },
]
export const DEMO_PASSWORD = 'demo123'

export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Dono',
  staff: 'Atendente',
  customer: 'Cliente',
  superadmin: 'Superadmin',
}

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/** Rota inicial após login, por papel. */
export function homeForRole(role: Role): string {
  if (role === 'superadmin') return '/platform'
  if (role === 'owner' || role === 'staff') return '/admin'
  return '/'
}

/** Aceita só caminhos internos (evita open redirect: `//evil.com`, `http://...`). */
export function safeRedirect(value: unknown): string | null {
  if (typeof value !== 'string') return null
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null
  return value
}

export function validateEmail(email: string): string | undefined {
  if (!email.trim()) return 'Informe o e-mail.'
  return isValidEmail(email.trim()) ? undefined : 'E-mail inválido.'
}

export function validatePassword(password: string): string | undefined {
  if (password.length < 6) return 'A senha deve ter ao menos 6 caracteres.'
  return undefined
}

/** 0 (fraca) a 4 (forte). */
export function passwordStrength(password: string): number {
  let score = 0
  if (password.length >= 6) score++
  if (password.length >= 10) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++
  return score
}

export const STRENGTH_LABELS = ['Muito fraca', 'Fraca', 'Média', 'Boa', 'Forte']

export function defaultHours(): BusinessHours[] {
  return ([0, 1, 2, 3, 4, 5, 6] as const).map((weekday) => ({
    weekday,
    open: '18:00',
    close: '23:00',
    closed: false,
  }))
}

/** Normaliza para 7 dias (ordenados), preenchendo os que faltam. */
export function normalizeHours(hours: BusinessHours[] | undefined): BusinessHours[] {
  const base = defaultHours()
  return base.map((d) => ({ ...d, ...(hours ?? []).find((h) => h.weekday === d.weekday) }))
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

/** Loja aberta agora? Respeita pausa manual, dia fechado e horários que viram a meia-noite. */
export function isOpenNow(
  tenant: Pick<Tenant, 'hours' | 'paused'>,
  now: Date = new Date(),
): boolean {
  if (tenant.paused) return false
  if (!tenant.hours.length) return true
  const minutes = now.getHours() * 60 + now.getMinutes()
  const today = tenant.hours.find((h) => h.weekday === now.getDay())
  if (today && !today.closed) {
    const open = toMinutes(today.open)
    const close = toMinutes(today.close)
    if (open <= close ? minutes >= open && minutes <= close : minutes >= open) return true
  }
  // Turno de ontem que atravessa a meia-noite.
  const yesterday = tenant.hours.find((h) => h.weekday === (now.getDay() + 6) % 7)
  if (yesterday && !yesterday.closed) {
    const open = toMinutes(yesterday.open)
    const close = toMinutes(yesterday.close)
    if (open > close && minutes <= close) return true
  }
  return false
}

export function validateHours(hours: BusinessHours[]): string | undefined {
  for (const h of hours) {
    if (h.closed) continue
    if (!/^\d{2}:\d{2}$/.test(h.open) || !/^\d{2}:\d{2}$/.test(h.close))
      return `Horário inválido em ${WEEKDAYS[h.weekday]}.`
    if (h.open === h.close) return `Abertura e fechamento iguais em ${WEEKDAYS[h.weekday]}.`
  }
  return undefined
}

/** Cor de texto legível sobre uma cor hex (#rrggbb). */
export function foregroundFor(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!m) return '#ffffff'
  const n = parseInt(m[1]!, 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#171717' : '#ffffff'
}

export const isHexColor = (v: string) => /^#[0-9a-f]{6}$/i.test(v)

export const MAX_LOGO_BYTES = 1024 * 1024
export function validateLogo(file: File): string | undefined {
  if (!file.type.startsWith('image/')) return 'Envie um arquivo de imagem.'
  if (file.size > MAX_LOGO_BYTES) return 'A imagem deve ter até 1 MB.'
  return undefined
}
