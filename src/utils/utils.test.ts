import { describe, it, expect, vi } from 'vitest'
import { ApiError, errorMessage } from '@/utils/errors'
import { generateId } from '@/utils/id'

describe('errorMessage', () => {
  it('usa a mensagem de Error', () => {
    expect(errorMessage(new Error('x'))).toBe('x')
    expect(errorMessage(new ApiError('nf', 404, 'NOT_FOUND'))).toBe('nf')
  })
  it('retorna fallback para valores desconhecidos', () => {
    expect(errorMessage('str')).toBe('Erro inesperado.')
    expect(errorMessage(null)).toBe('Erro inesperado.')
  })
})

describe('ApiError', () => {
  it('guarda status e code', () => {
    const e = new ApiError('m', 500, 'STORAGE')
    expect(e).toBeInstanceOf(Error)
    expect(e.name).toBe('ApiError')
    expect(e.status).toBe(500)
    expect(e.code).toBe('STORAGE')
  })
})

describe('generateId', () => {
  it('gera ids únicos', () => {
    expect(generateId()).not.toBe(generateId())
  })
  it('usa fallback sem crypto.randomUUID', () => {
    vi.stubGlobal('crypto', {})
    expect(generateId()).toMatch(/^id-/)
    vi.unstubAllGlobals()
  })
})
