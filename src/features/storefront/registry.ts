import { defineAsyncComponent, markRaw, type Component } from 'vue'
import type { Address, DeliveryQuote, PaymentMethod } from '@/domain'

/**
 * PONTOS DE EXTENSÃO DO CHECKOUT
 *
 * Os agentes `delivery` e `payments` podem substituir os fallbacks simples de endereço/pagamento:
 *  - registrando em runtime: `registerCheckoutSlot('delivery', Componente)` (ex.: no `index.ts` da feature); ou
 *  - criando o arquivo convencional (descoberto automaticamente):
 *      `src/features/delivery/checkout/DeliveryStep.vue`
 *      `src/features/payments/checkout/PaymentStep.vue`
 *
 * Contrato de props/eventos (v-model):
 *  - delivery: props { tenantId, subtotalCents, modelValue: DeliverySelection } -> emite `update:modelValue`
 *  - payment:  props { tenantId, totalCents,  modelValue: PaymentSelection }  -> emite `update:modelValue`
 */
export interface DeliverySelection {
  address?: Address
  quote?: DeliveryQuote
}
export interface PaymentSelection {
  method: PaymentMethod
  changeForCents?: number
}

export type CheckoutSlot = 'delivery' | 'payment'

const globs: Record<CheckoutSlot, Record<string, () => Promise<unknown>>> = {
  delivery: import.meta.glob('../delivery/checkout/DeliveryStep.vue'),
  payment: import.meta.glob('../payments/checkout/PaymentStep.vue'),
}

const registered: Partial<Record<CheckoutSlot, Component>> = {}

export function registerCheckoutSlot(slot: CheckoutSlot, component: Component) {
  registered[slot] = markRaw(component)
}

/** Componente de uma feature externa para o slot, ou `null` (usa o fallback). */
export function resolveCheckoutSlot(slot: CheckoutSlot): Component | null {
  if (registered[slot]) return registered[slot]!
  const loader = Object.values(globs[slot])[0]
  return loader ? markRaw(defineAsyncComponent(loader as () => Promise<Component>)) : null
}
