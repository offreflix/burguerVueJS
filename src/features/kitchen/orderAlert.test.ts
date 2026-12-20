import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useOrderAlert } from './orderAlert'

function fakeAudio(state: 'running' | 'suspended', resumeTo: 'running' | 'suspended' = 'running') {
  const osc = vi.fn(() => ({
    type: '',
    frequency: { value: 0 },
    connect: (n: unknown) => n,
    start: vi.fn(),
    stop: vi.fn(),
  }))
  const gain = vi.fn(() => ({
    gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: (n: unknown) => n,
  }))
  class Ctx {
    state = state
    currentTime = 0
    destination = {}
    createOscillator = osc
    createGain = gain
    resume = vi.fn(async () => {
      this.state = resumeTo
    })
  }
  vi.stubGlobal('AudioContext', Ctx)
  return { osc }
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('useOrderAlert', () => {
  it('não toca quando mudo', async () => {
    const { osc } = fakeAudio('running')
    expect(await useOrderAlert().beep()).toBe(false)
    expect(osc).not.toHaveBeenCalled()
  })

  it('enable persiste preferência e toca dois bipes', async () => {
    const { osc } = fakeAudio('suspended')
    const a = useOrderAlert()
    await a.enable()
    expect(localStorage.getItem('burguer:kitchen:sound')).toBe('1')
    expect(osc).toHaveBeenCalledTimes(2)
    a.mute()
    expect(useOrderAlert().enabled.value).toBe(false)
  })

  it('autoplay bloqueado marca blocked e não lança', async () => {
    fakeAudio('suspended', 'suspended')
    localStorage.setItem('burguer:kitchen:sound', '1')
    const a = useOrderAlert()
    expect(await a.beep()).toBe(false)
    expect(a.blocked.value).toBe(true)
  })

  it('sem Web Audio não quebra', async () => {
    vi.stubGlobal('AudioContext', undefined)
    const a = useOrderAlert()
    await a.enable()
    expect(await a.beep()).toBe(false)
  })
})
