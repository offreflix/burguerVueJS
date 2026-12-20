import { beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMockServices, resetMockData } from '@/services/mock'
import { DEMO_TENANT_ID } from '@/services/mock/seed'
import { resetServices, setServices } from '@/services/container'
import DeliveryStep from './DeliveryStep.vue'
import { zoneFromForm, emptyZoneForm } from './zoneForm'
import { isAddressComplete } from './useDeliveryQuote'

const T = DEMO_TENANT_ID
const addr = (zip: string, neighborhood: string) => ({
  zip,
  street: 'Rua X',
  number: '1',
  neighborhood,
  city: 'São Paulo',
  state: 'SP',
})

let s: ReturnType<typeof createMockServices>
beforeEach(() => {
  resetMockData()
  s = createMockServices()
  resetServices()
  setServices(s)
})

describe('DeliveryService mock', () => {
  it('cobra taxa, tempo inclui preparo e respeita mínimo', async () => {
    const q = await s.delivery.quote(T, addr('01310100', 'Bela Vista'), 3000)
    expect(q).toMatchObject({ available: true, feeCents: 500, etaMinutes: 55 })
    const low = await s.delivery.quote(T, addr('01310100', 'Bela Vista'), 500)
    expect(low.available).toBe(false)
    expect(low.reason).toMatch(/faltam/)
  })

  it('frete grátis acima do valor configurado', async () => {
    const q = await s.delivery.quote(T, addr('01310100', 'Bela Vista'), 9000)
    expect(q).toMatchObject({ available: true, feeCents: 0, freeShipping: true })
  })

  it('zona inativa e fora da área não atendem', async () => {
    expect((await s.delivery.quote(T, addr('03308000', 'Tatuapé'), 9000)).available).toBe(false)
    expect((await s.delivery.quote(T, addr('99999999', 'Nada'), 9000)).available).toBe(false)
  })

  it('entrega desabilitada nas configurações', async () => {
    const cur = await s.delivery.getSettings(T)
    await s.delivery.saveSettings(T, { ...cur, deliveryEnabled: false })
    const q = await s.delivery.quote(T, addr('01310100', 'Bela Vista'), 3000)
    expect(q.available).toBe(false)
    expect(q.reason).toMatch(/retirada/i)
  })

  it('CRUD de zonas e CEPs novos', async () => {
    const z = await s.delivery.saveZone(T, {
      name: 'Nova',
      neighborhoods: ['X'],
      zipPrefixes: [],
      feeCents: 100,
      minOrderCents: 0,
      etaMinutes: 10,
      active: true,
    })
    expect((await s.delivery.listZones(T)).some((i) => i.id === z.id)).toBe(true)
    await s.delivery.deleteZone(T, z.id)
    expect((await s.delivery.listZones(T)).some((i) => i.id === z.id)).toBe(false)
    expect((await s.delivery.lookupCep('04077-000'))?.neighborhood).toBe('Moema')
  })
})

describe('zoneForm', () => {
  it('valida e converte', () => {
    expect(zoneFromForm(emptyZoneForm()).zone).toBeUndefined()
    const { zone } = zoneFromForm({
      ...emptyZoneForm(),
      name: 'Z',
      neighborhoods: 'A, B',
      zipPrefixes: '01310-',
      fee: '5,50',
      min: '20',
      eta: '30',
    })
    expect(zone).toMatchObject({ feeCents: 550, minOrderCents: 2000, zipPrefixes: ['01310'] })
  })
  it('isAddressComplete', () => {
    expect(isAddressComplete(addr('01310100', 'Bela Vista'))).toBe(true)
    expect(isAddressComplete({ zip: '123' })).toBe(false)
  })
})

describe('DeliveryStep', () => {
  it('autopreenche pelo CEP e emite seleção válida', async () => {
    const w = mount(DeliveryStep, { props: { tenantId: T, subtotalCents: 3000 } })
    await flushPromises()
    const cep = w.find('input[autocomplete="postal-code"]')
    await cep.setValue('01310-100')
    await flushPromises()
    await new Promise((r) => setTimeout(r, 300))
    await flushPromises()
    const inputs = w.findAll('input.control').map((i) => (i.element as HTMLInputElement).value)
    expect(inputs).toContain('Avenida Paulista')
    const last = w.emitted('update:modelValue')!.at(-1)![0] as { valid: boolean }
    expect(last).toBeDefined()
    // número ainda vazio => inválido
    expect(last.valid).toBe(false)
  })

  it('retirada não cobra frete', async () => {
    const w = mount(DeliveryStep, { props: { tenantId: T, subtotalCents: 1000 } })
    await flushPromises()
    await w.find('input[value="pickup"]').setValue(true)
    await flushPromises()
    const last = w.emitted('update:modelValue')!.at(-1)![0]
    expect(last).toMatchObject({ type: 'pickup', feeCents: 0, valid: true })
  })
})
