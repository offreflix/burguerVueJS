import { describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import type { ErrorReporter } from '@/services/contracts'
import {
  createConsentAwareAnalytics,
  createHttpErrorReporter,
  createPlausibleAnalytics,
  withDedupe,
} from './adapters'
import { installGlobalErrorHandlers } from './setup'

describe('adapters', () => {
  it('analytics só repassa com consentimento', () => {
    const inner = { track: vi.fn(), page: vi.fn() }
    let ok = false
    const a = createConsentAwareAnalytics(inner, () => ok)
    a.track('x')
    a.page('/')
    expect(inner.track).not.toHaveBeenCalled()
    ok = true
    a.track('x')
    expect(inner.track).toHaveBeenCalledOnce()
  })

  it('plausible envia evento via fetch', () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response())
    createPlausibleAnalytics({ domain: 'a.com', fetchImpl }).track('signup', { plan: 'pro' })
    expect(fetchImpl.mock.calls[0]![0]).toBe('https://plausible.io/api/event')
  })

  it('http reporter serializa erro', () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response())
    createHttpErrorReporter({ endpoint: '/e', fetchImpl }).captureException(new Error('boom'))
    const body = JSON.parse(fetchImpl.mock.calls[0]![1].body as string)
    expect(body.error.message).toBe('boom')
  })

  it('dedupe ignora repetição dentro da janela', () => {
    const inner: ErrorReporter = { captureException: vi.fn(), captureMessage: vi.fn() }
    let t = 0
    const r = withDedupe(inner, 1000, () => t)
    r.captureException(new Error('a'))
    r.captureException(new Error('a'))
    t = 2000
    r.captureException(new Error('a'))
    expect(inner.captureException).toHaveBeenCalledTimes(2)
  })
})

describe('installGlobalErrorHandlers', () => {
  it('captura unhandledrejection e erro de window', () => {
    const errors: ErrorReporter = { captureException: vi.fn(), captureMessage: vi.fn() }
    const off = installGlobalErrorHandlers(createApp({}), errors)
    window.dispatchEvent(new ErrorEvent('error', { error: new Error('x'), message: 'x' }))
    expect(errors.captureException).toHaveBeenCalledOnce()
    off()
    window.dispatchEvent(new ErrorEvent('error', { error: new Error('y'), message: 'y' }))
    expect(errors.captureException).toHaveBeenCalledOnce()
  })
})
