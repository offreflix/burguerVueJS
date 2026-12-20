import type { PlanLimits } from '@/domain'
import { LIMIT_LABEL, limitText, type LimitKey } from './plans'

export interface LimitCheck {
  allowed: boolean
  limit: number | null
  used: number
  remaining: number | null
  /** Mensagem pronta para exibir quando bloqueado. */
  message: string
}

/** Função pura: `adding` unidades cabem no limite? Ilimitado (`null`) sempre cabe. */
export function checkLimit(
  limits: PlanLimits | null,
  key: LimitKey,
  used: number,
  adding = 1,
): LimitCheck {
  const limit = limits ? limits[key] : null
  const allowed = limit === null || used + adding <= limit
  return {
    allowed,
    limit,
    used,
    remaining: limit === null ? null : Math.max(0, limit - used),
    message: allowed
      ? ''
      : `Limite do plano atingido: ${LIMIT_LABEL[key]} (${used}/${limitText(limit)}). Faça upgrade em /admin/billing.`,
  }
}
