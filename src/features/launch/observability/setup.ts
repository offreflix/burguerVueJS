import type { App } from 'vue'
import type { Router } from 'vue-router'
import { setServices, services } from '@/services/container'
import type { AnalyticsService, ErrorReporter } from '@/services/contracts'
import {
  createConsentAwareAnalytics,
  createHttpErrorReporter,
  createPlausibleAnalytics,
  withDedupe,
} from './adapters'
import { lastError } from './lastError'

const env = import.meta.env as Record<string, string | undefined>

/** Escolhe adaptadores pelas variáveis VITE_* (sem elas, ficam os mocks que logam no console em DEV). */
export function buildAdapters(): { analytics: AnalyticsService; errors: ErrorReporter } {
  const baseAnalytics = services.analytics
  const baseErrors = services.errors
  const analytics = env.VITE_PLAUSIBLE_DOMAIN
    ? createPlausibleAnalytics({ domain: env.VITE_PLAUSIBLE_DOMAIN, host: env.VITE_PLAUSIBLE_HOST })
    : baseAnalytics
  const errors = env.VITE_ERROR_ENDPOINT
    ? createHttpErrorReporter({ endpoint: env.VITE_ERROR_ENDPOINT, release: env.VITE_RELEASE })
    : baseErrors
  return { analytics: createConsentAwareAnalytics(analytics), errors: withDedupe(errors) }
}

/** Captura global: Vue (errorHandler), `window.onerror` e `unhandledrejection`. Retorna `uninstall`. */
export function installGlobalErrorHandlers(app: App, errors: ErrorReporter): () => void {
  app.config.errorHandler = (err, _instance, info) => {
    lastError.value = err
    errors.captureException(err, { source: 'vue', info })
  }
  const onError = (e: ErrorEvent) =>
    errors.captureException(e.error ?? e.message, { source: 'window.onerror' })
  const onRejection = (e: PromiseRejectionEvent) =>
    errors.captureException(e.reason, { source: 'unhandledrejection' })
  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onRejection)
  return () => {
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onRejection)
  }
}

export function setupObservability(app: App, router: Router): void {
  const { analytics, errors } = buildAdapters()
  setServices({ analytics, errors })
  installGlobalErrorHandlers(app, errors)
  router.onError((err) => {
    lastError.value = err
    errors.captureException(err, { source: 'router' })
  })
  router.afterEach((to, from) => {
    if (to.fullPath !== from.fullPath) analytics.page(to.path)
  })
}
