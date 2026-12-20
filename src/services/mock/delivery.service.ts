import type { DeliveryQuote, DeliverySettings } from '@/domain'
import { formatBRL } from '@/utils/format'
import { isValidCEP, onlyDigits } from '@/utils/validation'
import type { DeliveryService } from '../contracts'
import { delay, scopeToTenant } from './collection'
import { deliverySettingsCol, zonesCol } from './db'
import { CEP_DB, defaultDeliverySettings } from './seed'

const zones = (t: string) => scopeToTenant(zonesCol(), t)
async function loadSettings(tenantId: string): Promise<DeliverySettings> {
  const found = deliverySettingsCol()
    .readAll()
    .find((s) => s.tenantId === tenantId)
  return found ?? defaultDeliverySettings(tenantId)
}
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

// TODO(agent-5): delivery — raio por distância/geocoding, taxa por faixa, retirada no balcão,
// ViaCEP real (https://viacep.com.br/ws/{cep}/json/). Lembre de liberar o host na CSP (connect-src).
export function createDeliveryMock(): DeliveryService {
  return {
    async lookupCep(cep) {
      if (!isValidCEP(cep)) return delay(null)
      const digits = onlyDigits(cep)
      const hit = CEP_DB[digits]
      return delay(hit ? { zip: digits, ...hit } : null)
    },

    async quote(tenantId, address, subtotalCents) {
      const settings = await loadSettings(tenantId)
      if (!settings.deliveryEnabled) {
        return delay({
          available: false,
          feeCents: 0,
          etaMinutes: 0,
          reason: 'A loja não está fazendo entregas no momento. Escolha retirada.',
        })
      }
      const active = await zones(tenantId).list((z) => z.active)
      const zip = onlyDigits(address.zip)
      const zone = active.find(
        (z) =>
          z.zipPrefixes.some((p) => zip.startsWith(p)) ||
          z.neighborhoods.some((n) => norm(n) === norm(address.neighborhood)),
      )
      let quote: DeliveryQuote
      if (!zone) {
        quote = {
          available: false,
          feeCents: 0,
          etaMinutes: 0,
          reason: 'Ainda não entregamos neste endereço. Você pode optar pela retirada na loja.',
        }
      } else {
        const eta = zone.etaMinutes + settings.prepMinutes
        const base = { zoneId: zone.id, zoneName: zone.name, minOrderCents: zone.minOrderCents }
        if (subtotalCents < zone.minOrderCents) {
          quote = {
            ...base,
            available: false,
            feeCents: zone.feeCents,
            etaMinutes: eta,
            reason: `Pedido mínimo para ${zone.name}: faltam ${formatBRL(zone.minOrderCents - subtotalCents)}.`,
          }
        } else {
          const free =
            settings.freeShippingAboveCents > 0 && subtotalCents >= settings.freeShippingAboveCents
          quote = {
            ...base,
            available: true,
            feeCents: free ? 0 : zone.feeCents,
            etaMinutes: eta,
            freeShipping: free || undefined,
          }
        }
      }
      return delay(quote)
    },

    listZones: (tenantId) => zones(tenantId).list(),

    async saveZone(tenantId, zone) {
      const z = zones(tenantId)
      if (zone.id && (await z.get(zone.id))) return z.update(zone.id, zone)
      return z.insert(zone)
    },

    deleteZone: (tenantId, id) => zones(tenantId).remove(id),

    getSettings: async (tenantId) => delay(await loadSettings(tenantId)),

    async saveSettings(tenantId, settings) {
      const saved: DeliverySettings = { ...settings, id: tenantId, tenantId }
      return deliverySettingsCol().upsert(saved)
    },
  }
}
