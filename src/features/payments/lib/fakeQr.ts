/**
 * QR code FAKE (placeholder determinístico) — NÃO é um QR válido nem escaneável.
 * Serve só para ilustrar a tela de Pix no modo demo. No backend real, use o `qrCodeImage`/BR Code do gateway.
 */
const SIZE = 25

function hash(text: string): () => number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return (h >>> 0) / 4294967296
  }
}

export function fakeQrMatrix(seed: string): boolean[][] {
  const rnd = hash(seed || 'seed')
  const m: boolean[][] = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => rnd() > 0.5),
  )
  const finder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++)
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r
        const cc = c0 + c
        if (rr < 0 || cc < 0 || rr >= SIZE || cc >= SIZE) continue
        const edge = r === 0 || r === 6 || c === 0 || c === 6
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4
        m[rr]![cc] = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (edge || core)
      }
  }
  finder(0, 0)
  finder(0, SIZE - 7)
  finder(SIZE - 7, 0)
  return m
}

/** Caminho SVG (um único <path>) das células escuras. */
export function fakeQrPath(seed: string): { d: string; size: number } {
  const m = fakeQrMatrix(seed)
  let d = ''
  m.forEach((row, r) =>
    row.forEach((on, c) => {
      if (on) d += `M${c} ${r}h1v1h-1z`
    }),
  )
  return { d, size: SIZE }
}
