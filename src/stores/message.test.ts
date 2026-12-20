import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useMessageStore } from '@/stores/message'

beforeEach(() => {
  setActivePinia(createPinia())
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

describe('message store', () => {
  it('mostra e limpa após 3s por padrão', () => {
    const s = useMessageStore()
    s.show('oi')
    expect(s.text).toBe('oi')
    vi.advanceTimersByTime(2999)
    expect(s.text).toBe('oi')
    vi.advanceTimersByTime(1)
    expect(s.text).toBe('')
  })

  it('nova mensagem reinicia o timer', () => {
    const s = useMessageStore()
    s.show('a', 1000)
    vi.advanceTimersByTime(800)
    s.show('b', 1000)
    vi.advanceTimersByTime(800)
    expect(s.text).toBe('b')
    vi.advanceTimersByTime(200)
    expect(s.text).toBe('')
  })
})
