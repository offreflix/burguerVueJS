import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { resetServices, services } from '@/services/container'
import { resetMockData } from '@/services/mock'
import { DEMO_TENANT_ID } from '@/services/mock/seed'
import { useSessionStore } from '@/stores/session'
import {
  foregroundFor,
  homeForRole,
  isOpenNow,
  normalizeHours,
  passwordStrength,
  safeRedirect,
  validateEmail,
  validateHours,
} from './lib'
import { useAuthAccountStore } from './stores/authAccount'

beforeEach(() => {
  resetMockData()
  setActivePinia(createPinia())
})
afterEach(() => resetServices())

describe('lib', () => {
  it('safeRedirect bloqueia open redirect', () => {
    expect(safeRedirect('/admin')).toBe('/admin')
    expect(safeRedirect('//evil.com')).toBeNull()
    expect(safeRedirect('https://evil.com')).toBeNull()
    expect(safeRedirect(undefined)).toBeNull()
  })
  it('homeForRole', () => {
    expect(homeForRole('superadmin')).toBe('/platform')
    expect(homeForRole('owner')).toBe('/admin')
    expect(homeForRole('customer')).toBe('/')
  })
  it('valida e-mail e força de senha', () => {
    expect(validateEmail('x')).toBeTruthy()
    expect(validateEmail('a@b.co')).toBeUndefined()
    expect(passwordStrength('abc')).toBe(0)
    expect(passwordStrength('Abcdefghij1!')).toBe(4)
  })
  it('isOpenNow respeita horário, pausa e virada de meia-noite', () => {
    const hours = normalizeHours([{ weekday: 5, open: '18:00', close: '02:00' }])
    const fri2000 = new Date(2026, 0, 2, 20, 0) // sexta
    const sat0100 = new Date(2026, 0, 3, 1, 0)
    const fri1000 = new Date(2026, 0, 2, 10, 0)
    expect(isOpenNow({ hours }, fri2000)).toBe(true)
    expect(isOpenNow({ hours }, sat0100)).toBe(true)
    expect(isOpenNow({ hours }, fri1000)).toBe(false)
    expect(isOpenNow({ hours, paused: true }, fri2000)).toBe(false)
  })
  it('validateHours e foregroundFor', () => {
    expect(validateHours([{ weekday: 0, open: '10:00', close: '10:00' }])).toBeTruthy()
    expect(
      validateHours([{ weekday: 0, open: '10:00', close: '10:00', closed: true }]),
    ).toBeUndefined()
    expect(foregroundFor('#ffffff')).toBe('#171717')
    expect(foregroundFor('#000000')).toBe('#ffffff')
  })
})

describe('authAccount store + serviços', () => {
  it('signIn atualiza a sessão e signOut limpa', async () => {
    const account = useAuthAccountStore()
    const session = useSessionStore()
    await account.signIn('owner@burguerstation.test', 'demo123')
    expect(session.role).toBe('owner')
    expect(account.tenantId).toBe(DEMO_TENANT_ID)
    await account.signOut()
    expect(session.isAuthenticated).toBe(false)
    await expect(account.signIn('owner@burguerstation.test', 'errada')).rejects.toThrow()
  })

  it('superadmin escolhe a loja ativa', async () => {
    const account = useAuthAccountStore()
    await account.signIn('admin@burguer.test', 'demo123')
    expect(account.needsTenantPick).toBe(true)
    await account.loadTenants()
    account.setActiveTenant(DEMO_TENANT_ID)
    expect(account.tenantId).toBe(DEMO_TENANT_ID)
  })

  it('cadastro de lojista cria loja com slug informado', async () => {
    const account = useAuthAccountStore()
    const s = await account.signUp({
      name: 'Zé',
      email: 'ze@loja.test',
      password: 'segredo1',
      role: 'owner',
      tenantName: 'ze-burger',
    })
    const t = await services.tenants.getById(s.user.tenantId!)
    expect(t?.slug).toBe('ze-burger')
    expect(await services.tenants.isSlugAvailable('ze-burger')).toBe(false)
  })

  it('equipe: convida, bloqueia e-mail duplicado e remove', async () => {
    const staff = await services.auth.inviteStaff(DEMO_TENANT_ID, {
      name: 'Ana',
      email: 'ana@x.test',
    })
    expect((await services.auth.listStaff(DEMO_TENANT_ID)).some((u) => u.id === staff.id)).toBe(
      true,
    )
    await expect(
      services.auth.inviteStaff(DEMO_TENANT_ID, { name: 'Ana 2', email: 'ANA@x.test' }),
    ).rejects.toThrow(/e-mail/)
    await services.auth.removeStaff(DEMO_TENANT_ID, staff.id)
    expect((await services.auth.listStaff(DEMO_TENANT_ID)).some((u) => u.id === staff.id)).toBe(
      false,
    )
  })

  it('configurações: atualiza horário, tema e pausa da loja', async () => {
    const t = await services.tenants.update(DEMO_TENANT_ID, {
      paused: true,
      hours: normalizeHours([]),
      theme: { primary: '#dc2626', primaryForeground: '#ffffff' },
    })
    expect(t.paused).toBe(true)
    expect(t.theme.primary).toBe('#dc2626')
  })
})
