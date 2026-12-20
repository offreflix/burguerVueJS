import type { Id, ISODateTime } from './common'

export type ConsentKind = 'terms' | 'privacy' | 'marketing' | 'analytics' | 'cookies'

/** Registro imutável de consentimento (LGPD): cada mudança gera um novo registro. */
export interface ConsentRecord {
  id: Id
  /** Usuário logado ou id anônimo do navegador. */
  subjectId: string
  tenantId?: Id
  kind: ConsentKind
  granted: boolean
  /** Versão do documento aceito (ex.: `2026-01`). */
  version: string
  at: ISODateTime
}
