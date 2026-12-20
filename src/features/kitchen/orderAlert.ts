import { ref } from 'vue'

const KEY = 'burguer:kitchen:sound'

type AudioCtor = typeof AudioContext

function getCtor(): AudioCtor | undefined {
  const w = globalThis as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor }
  return w.AudioContext ?? w.webkitAudioContext
}

function readPref(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Alerta sonoro de novo pedido, gerado pela Web Audio API (sem arquivos).
 * Respeita o autoplay: o contexto só é criado/retomado após um clique do usuário (`enable`).
 */
export function useOrderAlert() {
  const enabled = ref(readPref())
  /** `true` quando o navegador ainda bloqueia o áudio (precisa de um clique). */
  const blocked = ref(false)
  let ctx: AudioContext | null = null

  function ensureContext(): AudioContext | null {
    if (ctx) return ctx
    const Ctor = getCtor()
    if (!Ctor) return null
    try {
      ctx = new Ctor()
    } catch {
      ctx = null
    }
    return ctx
  }

  function persist() {
    try {
      localStorage.setItem(KEY, enabled.value ? '1' : '0')
    } catch {
      /* armazenamento indisponível: preferência vale só nesta sessão */
    }
  }

  /** Dois bipes curtos (880 Hz → 1175 Hz). Retorna `false` se não tocou. */
  async function beep(): Promise<boolean> {
    if (!enabled.value) return false
    const c = ensureContext()
    if (!c) return false
    if (c.state === 'suspended') {
      try {
        await c.resume()
      } catch {
        /* ignorado: tratado abaixo */
      }
    }
    if (c.state !== 'running') {
      blocked.value = true
      return false
    }
    blocked.value = false
    const t0 = c.currentTime
    ;[880, 1175].forEach((freq, i) => {
      const osc = c.createOscillator()
      const gain = c.createGain()
      const start = t0 + i * 0.22
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18)
      osc.connect(gain).connect(c.destination)
      osc.start(start)
      osc.stop(start + 0.2)
    })
    return true
  }

  /** Chamar a partir de um clique: ativa o som, destrava o áudio e toca um bipe de teste. */
  async function enable() {
    enabled.value = true
    persist()
    const c = ensureContext()
    if (c?.state === 'suspended') await c.resume().catch(() => undefined)
    blocked.value = !!c && c.state !== 'running'
    await beep()
  }

  function mute() {
    enabled.value = false
    persist()
  }

  async function toggle() {
    if (enabled.value) mute()
    else await enable()
  }

  /** Após recarregar a página o áudio volta bloqueado até o primeiro clique. */
  function unlockOnGesture() {
    const c = ensureContext()
    if (c?.state === 'suspended')
      void c.resume().then(() => (blocked.value = c.state !== 'running'))
  }

  return { enabled, blocked, beep, enable, mute, toggle, unlockOnGesture }
}
