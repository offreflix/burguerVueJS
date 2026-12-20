import { computed, onScopeDispose, ref, toValue, type MaybeRefOrGetter } from 'vue'
import type { Address, CepLookup, DeliveryQuote, DeliverySettings } from '@/domain'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { isValidCEP, onlyDigits } from '@/utils/validation'

export type AddressDraft = Partial<Address>

/** Endereço pronto para cotar/pedir (CEP válido + campos obrigatórios). */
export function isAddressComplete(a: AddressDraft): a is Address {
  return !!(
    a.zip &&
    isValidCEP(a.zip) &&
    a.street?.trim() &&
    a.number?.trim() &&
    a.neighborhood?.trim() &&
    a.city?.trim() &&
    a.state?.trim()
  )
}

/** Cotação de frete e consulta de CEP (via `services.delivery`; troque por backend sem mexer aqui). */
export function useDeliveryQuote(tenantId: MaybeRefOrGetter<string | null | undefined>) {
  const quote = ref<DeliveryQuote | null>(null)
  const settings = ref<DeliverySettings | null>(null)
  const loading = ref(false)
  const cepLoading = ref(false)
  const error = ref<string | null>(null)
  const cepError = ref<string | null>(null)
  let seq = 0
  let disposed = false
  onScopeDispose(() => (disposed = true))

  async function loadSettings() {
    const t = toValue(tenantId)
    if (!t) return null
    try {
      const s = await services.delivery.getSettings(t)
      if (!disposed) settings.value = s
      return s
    } catch (e) {
      if (!disposed) error.value = errorMessage(e)
      return null
    }
  }

  /** Retorna dados do CEP ou `null` (e preenche `cepError`). */
  async function lookupCep(cep: string): Promise<CepLookup | null> {
    cepError.value = null
    if (!isValidCEP(cep)) {
      cepError.value = 'CEP inválido. Informe 8 dígitos.'
      return null
    }
    cepLoading.value = true
    try {
      const found = await services.delivery.lookupCep(onlyDigits(cep))
      if (!found && !disposed)
        cepError.value = 'CEP não encontrado. Preencha o endereço manualmente.'
      return found
    } catch (e) {
      cepError.value = errorMessage(e)
      return null
    } finally {
      cepLoading.value = false
    }
  }

  /** Cota o frete; só a chamada mais recente é aplicada. */
  async function requestQuote(address: AddressDraft, subtotalCents: number) {
    const t = toValue(tenantId)
    if (!t || !isAddressComplete(address)) {
      quote.value = null
      return null
    }
    const id = ++seq
    loading.value = true
    error.value = null
    try {
      const q = await services.delivery.quote(t, address, subtotalCents)
      if (id === seq && !disposed) quote.value = q
      return q
    } catch (e) {
      if (id === seq && !disposed) {
        error.value = errorMessage(e)
        quote.value = null
      }
      return null
    } finally {
      if (id === seq && !disposed) loading.value = false
    }
  }

  const feeCents = computed(() => (quote.value?.available ? quote.value.feeCents : 0))
  const unavailableReason = computed(() =>
    quote.value && !quote.value.available
      ? (quote.value.reason ?? 'Fora da área de entrega.')
      : null,
  )

  return {
    quote,
    settings,
    loading,
    cepLoading,
    error,
    cepError,
    feeCents,
    unavailableReason,
    loadSettings,
    lookupCep,
    requestQuote,
  }
}
