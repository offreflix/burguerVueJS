import type { DeliveryQuote } from '@/domain'
import { isValidCEP, onlyDigits } from '@/utils/validation'
import type { DeliveryService } from '../contracts'
import { delay, scopeToTenant } from './collection'
import { zonesCol } from './db'
import { CEP_DB } from './seed'

const zones = (t: string) => scopeToTenant(zonesCol(), t)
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
      const active = await zones(tenantId).list((z) => z.active)
      const zone = active.find(
        (z) =>
          z.zipPrefixes.some((p) => address.zip.startsWith(p)) ||
          z.neighborhoods.some((n) => norm(n) === norm(address.neighborhood)),
      )
      let quote: DeliveryQuote
      if (!zone) {
        quote = {
          available: false,
          feeCents: 0,
          etaMinutes: 0,
          reason: 'Não entregamos neste endereço.',
        }
      } else if (subtotalCents < zone.minOrderCents) {
        quote = {
          available: false,
          zoneId: zone.id,
          feeCents: zone.feeCents,
          etaMinutes: zone.etaMinutes,
          reason: 'Pedido abaixo do mínimo para esta região.',
        }
      } else {
        quote = {
          available: true,
          zoneId: zone.id,
          feeCents: zone.feeCents,
          etaMinutes: zone.etaMinutes,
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
  }
}
