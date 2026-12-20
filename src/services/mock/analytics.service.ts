import type { AnalyticsService, ErrorReporter } from '../contracts'

const log = (...args: unknown[]) => {
  if (import.meta.env.DEV && import.meta.env.MODE !== 'test') console.debug('[analytics]', ...args)
}

// TODO(agent-10): launch — plugar Plausible/GA4 (só após consentimento) e Sentry (ErrorReporter).
// Lembre de ajustar a CSP em vercel.json (script-src/connect-src) ao adicionar provedores.
export function createAnalyticsMock(): AnalyticsService {
  return {
    track: (event, props) => log('track', event, props),
    page: (path) => log('page', path),
  }
}

export function createErrorReporterMock(): ErrorReporter {
  return {
    captureException: (error, context) => console.error('[errors]', error, context),
    captureMessage: (message, level = 'info') => log('message', level, message),
  }
}
