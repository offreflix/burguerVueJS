import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetMockData } from '@/services/mock/db'
import { resetServices, services } from '@/services/container'
import { setMockLatency } from '@/services/mock/collection'
import type { CreateOrderInput } from '@/domain'
import {
  buildTimeline,
  buildWaLink,
  canCustomerCancel,
  estimateEta,
  samePhone,
  statusMessage,
} from './domain'
import { handleOrderChange, startNotificationBridge } from './bridge'
import { outboxService, ratingService, resetTrackingCache } from './service'

const T = 'tenant-demo'
let tenantId = ''

const input = (over: Partial<CreateOrderInput> = {}): CreateOrderInput => ({
  items: [{ productId: 'p', name: 'X-Burguer', unitPriceCents: 2000, quantity: 2, options: [] }],
  customer: { name: 'Ana', phone: '(11) 98888-7777', email: 'ana@example.test' },
  delivery: { type: 'delivery', feeCents: 500, etaMinutes: 30 },
  payment: { method: 'cash' },
  ...over,
})

beforeEach(async () => {
  setMockLatency(0)
  resetMockData()
  resetTrackingCache()
  resetServices()
  tenantId = (await services.tenants.list())[0]?.id ?? T
})
afterEach(() => resetMockData())

describe('domain', () => {
  it('monta timeline e omite pagamento em pedido em dinheiro', async () => {
    const o = await services.orders.create(tenantId, input())
    const steps = buildTimeline(o)
    expect(steps.map((s) => s.status)).not.toContain('pending_payment')
    expect(steps[0]).toMatchObject({ status: 'received', state: 'current' })
  })
  it('pickup não tem saiu para entrega; cancelado termina em cancelled', async () => {
    const o = await services.orders.create(
      tenantId,
      input({ delivery: { type: 'pickup', feeCents: 0 } }),
    )
    expect(buildTimeline(o).map((s) => s.status)).not.toContain('out_for_delivery')
    const c = await services.orders.cancel(tenantId, o.id)
    expect(buildTimeline(c).at(-1)).toMatchObject({ status: 'cancelled', state: 'current' })
  })
  it('previsão e cancelamento', async () => {
    const o = await services.orders.create(tenantId, input())
    expect(new Date(estimateEta(o)!).getTime() - new Date(o.createdAt).getTime()).toBe(30 * 60_000)
    expect(canCustomerCancel(o)).toBe(true)
    const p = await services.orders.updateStatus(tenantId, o.id, 'preparing')
    expect(canCustomerCancel(p)).toBe(false)
    expect(estimateEta(await services.orders.updateStatus(tenantId, o.id, 'cancelled'))).toBeNull()
  })
  it('mensagens, wa.me e telefone', async () => {
    const o = await services.orders.create(tenantId, input())
    const out = await services.orders.updateStatus(tenantId, o.id, 'preparing')
    const sent = await services.orders.updateStatus(tenantId, o.id, 'ready')
    const ofd = await services.orders.updateStatus(tenantId, sent.id, 'out_for_delivery')
    expect(statusMessage(ofd, 'Loja')).toContain('saiu para entrega')
    expect(out.status).toBe('preparing')
    expect(buildWaLink('(11) 98888-7777', 'oi mundo')).toBe(
      'https://wa.me/5511988887777?text=oi%20mundo',
    )
    expect(samePhone('11988887777', '(11) 98888-7777')).toBe(true)
    expect(samePhone('11988887777', '11911111111')).toBe(false)
  })
})

describe('avaliação', () => {
  it('valida nota e impede duplicidade', async () => {
    await expect(ratingService.rate(tenantId, 'o1', 0)).rejects.toThrow()
    const r = await ratingService.rate(tenantId, 'o1', 5, ' ótimo ')
    expect(r.comment).toBe('ótimo')
    expect((await ratingService.get(tenantId, 'o1'))?.stars).toBe(5)
    await expect(ratingService.rate(tenantId, 'o1', 4)).rejects.toThrow(/já foi avaliado/)
  })
})

describe('ponte de notificações', () => {
  it('gera notificações e mensagens (sem duplicar)', async () => {
    const off = await startNotificationBridge({
      tenantId,
      slug: 'burguer-station',
      storeName: 'Loja',
    })
    const o = await services.orders.create(tenantId, input())
    await new Promise((r) => setTimeout(r, 20))
    await services.orders.updateStatus(tenantId, o.id, 'preparing')
    await services.orders.updateStatus(tenantId, o.id, 'cancelled')
    await new Promise((r) => setTimeout(r, 20))
    off()
    const notes = await services.notifications.list(tenantId)
    expect(notes.map((n) => n.type)).toEqual(
      expect.arrayContaining(['order_created', 'order_status']),
    )
    const box = await outboxService.list(tenantId)
    const wa = box.filter((m) => m.channel === 'whatsapp')
    expect(wa.map((m) => m.status).sort()).toEqual(['cancelled', 'preparing', 'received'])
    expect(wa[0]!.link).toMatch(/^https:\/\/wa\.me\/5511988887777\?text=/)
    // reprocessar não duplica
    await handleOrderChange({ tenantId, slug: 's', storeName: 'L' }, { type: 'created', order: o })
    expect((await outboxService.list(tenantId)).length).toBe(box.length)
    expect((await services.notifications.list(tenantId)).length).toBe(notes.length)
  })
})
