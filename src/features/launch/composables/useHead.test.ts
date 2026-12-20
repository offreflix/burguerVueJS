import { describe, expect, it } from 'vitest'
import { applyHead } from './useHead'

describe('applyHead', () => {
  it('define title, description e noindex', () => {
    applyHead({ title: 'Termos', description: 'desc', noindex: true, canonical: '/termos' })
    expect(document.title).toBe('Termos | Make Your Burger')
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      'desc',
    )
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain(
      'noindex',
    )
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain(
      '/termos',
    )
  })
  it('remove robots quando não é noindex', () => {
    applyHead({ title: 'A', noindex: true })
    applyHead({ title: 'B' })
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
  })
})
