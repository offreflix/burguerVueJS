import type { AnalyticsService, ErrorReporter } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createAnalyticsHttp(_client?: HttpClient): AnalyticsService {
  return notImplementedService<AnalyticsService>({
    track: 'Plausible/GA4 `track` ou POST /events',
    page: 'Plausible/GA4 pageview ou POST /events',
  })
}

export function createErrorReporterHttp(_client?: HttpClient): ErrorReporter {
  return notImplementedService<ErrorReporter>({
    captureException: 'Sentry.captureException',
    captureMessage: 'Sentry.captureMessage',
  })
}
