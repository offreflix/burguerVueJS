import type { DeliveryZone } from '@/domain'
import { parseBRLToCents } from '@/utils/format'
import { onlyDigits } from '@/utils/validation'

/** Estado textual do formulário de zona. */
export interface ZoneForm {
  id?: string
  name: string
  neighborhoods: string
  zipPrefixes: string
  fee: string
  min: string
  eta: string
  active: boolean
}

export const emptyZoneForm = (): ZoneForm => ({
  id: undefined,
  name: '',
  neighborhoods: '',
  zipPrefixes: '',
  fee: '',
  min: '',
  eta: '40',
  active: true,
})

export const parseList = (text: string): string[] =>
  Array.from(
    new Set(
      text
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  )

const money = (c: number) => (c / 100).toFixed(2).replace('.', ',')

export function zoneToForm(z: DeliveryZone): ZoneForm {
  return {
    id: z.id,
    name: z.name,
    neighborhoods: z.neighborhoods.join(', '),
    zipPrefixes: z.zipPrefixes.join(', '),
    fee: money(z.feeCents),
    min: money(z.minOrderCents),
    eta: String(z.etaMinutes),
    active: z.active,
  }
}

/** Valida o formulário; devolve a zona (sem `tenantId`) ou os erros por campo. */
export function zoneFromForm(f: ZoneForm): {
  zone?: Omit<DeliveryZone, 'id' | 'tenantId'> & { id?: string }
  errors: Record<string, string>
} {
  const errors: Record<string, string> = {}
  const neighborhoods = parseList(f.neighborhoods)
  const zipPrefixes = parseList(f.zipPrefixes).map(onlyDigits).filter(Boolean)
  const eta = Math.round(Number(f.eta))
  const valid = (s: string) => /^\s*\d+([.,]\d{1,2})?\s*$/.test(s)
  if (!f.name.trim()) errors.name = 'Informe o nome da zona.'
  if (!neighborhoods.length && !zipPrefixes.length)
    errors.neighborhoods = 'Informe ao menos um bairro ou prefixo de CEP.'
  if (!valid(f.fee)) errors.fee = 'Informe um valor válido (ex.: 5,00).'
  if (!valid(f.min)) errors.min = 'Informe um valor válido (ex.: 20,00).'
  if (!Number.isFinite(eta) || eta <= 0) errors.eta = 'Informe um tempo em minutos maior que 0.'
  if (Object.keys(errors).length) return { errors }
  return {
    errors,
    zone: {
      id: f.id,
      name: f.name.trim(),
      neighborhoods,
      zipPrefixes,
      feeCents: parseBRLToCents(f.fee),
      minOrderCents: parseBRLToCents(f.min),
      etaMinutes: eta,
      active: f.active,
    },
  }
}
