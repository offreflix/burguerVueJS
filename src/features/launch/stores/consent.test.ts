import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { resetMockData } from '@/services/mock'
import { analyticsAllowed } from '../observability/consentGate'
import { useLaunchConsentStore } from './consent'

describe('consent store', () => {
  beforeEach(() => {
    resetMockData()
    setActivePinia(createPinia())
    analyticsAllowed.value = false
  })

  it('banner pendente até decidir; aceitar libera analytics', async () => {
    const s = useLaunchConsentStore()
    await s.load()
    expect(s.decided).toBe(false)
    await s.acceptAll()
    expect(s.decided).toBe(true)
    expect(analyticsAllowed.value).toBe(true)
  })

  it('recusar opcionais mantém analytics desligado', async () => {
    const s = useLaunchConsentStore()
    await s.rejectOptional()
    expect(s.decided).toBe(true)
    expect(analyticsAllowed.value).toBe(false)
  })
})
