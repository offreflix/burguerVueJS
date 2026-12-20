import type { AnalyticsService, ErrorReporter } from '@/services/contracts'
import { analyticsAllowed } from './consentGate'

type Props = Record<string, string | number | boolean>

/** Só repassa eventos se o usuário consentiu (LGPD). `allowed` é injetável para testes. */
export function createConsentAwareAnalytics(
  inner: AnalyticsService,
  allowed: () => boolean = () => analyticsAllowed.value,
): AnalyticsService {
  return {
    track: (event, props) => {
      if (allowed()) inner.track(event, props)
    },
    page: (path) => {
      if (allowed()) inner.page(path)
    },
  }
}

export interface PlausibleOptions {
  /** Domínio cadastrado no Plausible (ex.: `burguer.app`). */
  domain: string
  /** Host da instância (padrão `https://plausible.io`). Inclua-o em `connect-src` na CSP. */
  host?: string
  fetchImpl?: typeof fetch
}

/**
 * Adaptador Plausible via Events API (fetch) — não precisa de `<script>` externo, então a CSP
 * só pede `connect-src https://plausible.io`. Não usa cookies.
 */
export function createPlausibleAnalytics(opts: PlausibleOptions): AnalyticsService {
  const host = (opts.host ?? 'https://plausible.io').replace(/\/$/, '')
  const doFetch = opts.fetchImpl ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  const send = (name: string, props?: Props) => {
    void doFetch(`${host}/api/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      keepalive: true,
      body: JSON.stringify({
        name,
        url: window.location.href,
        domain: opts.domain,
        referrer: document.referrer || undefined,
        props,
      }),
    }).catch(() => undefined)
  }
  return {
    track: (event, props) => send(event, props),
    page: () => send('pageview'),
  }
}

export interface HttpReporterOptions {
  /** Endpoint que recebe o JSON (função própria, túnel do Sentry, Edge Function...). */
  endpoint: string
  release?: string
  fetchImpl?: typeof fetch
}

function serialize(error: unknown): { name: string; message: string; stack?: string } {
  if (error instanceof Error)
    return { name: error.name, message: error.message, stack: error.stack }
  return { name: 'NonError', message: typeof error === 'string' ? error : safeJson(error) }
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

/** Adaptador genérico de erros via HTTP (ponto de extensão para Sentry/GlitchTip). */
export function createHttpErrorReporter(opts: HttpReporterOptions): ErrorReporter {
  const doFetch = opts.fetchImpl ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  const post = (payload: Record<string, unknown>) => {
    void doFetch(opts.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        ...payload,
        release: opts.release,
        url: window.location.pathname,
        ua: navigator.userAgent,
        at: new Date().toISOString(),
      }),
    }).catch(() => undefined)
  }
  return {
    captureException: (error, context) =>
      post({ level: 'error', error: serialize(error), context }),
    captureMessage: (message, level = 'info') => post({ level, message }),
  }
}

/** Evita inundar o reporter com o mesmo erro repetido (janela de 5 s). */
export function withDedupe(
  inner: ErrorReporter,
  windowMs = 5000,
  now: () => number = Date.now,
): ErrorReporter {
  const seen = new Map<string, number>()
  const keyOf = (e: unknown) => {
    const s = serialize(e)
    return `${s.name}:${s.message}`
  }
  return {
    captureException(error, context) {
      const key = keyOf(error)
      const t = now()
      const last = seen.get(key)
      if (last !== undefined && t - last < windowMs) return
      seen.set(key, t)
      if (seen.size > 100) seen.clear()
      inner.captureException(error, context)
    },
    captureMessage: (m, l) => inner.captureMessage(m, l),
  }
}
