<template>
  <section class="delivery" aria-labelledby="delivery-title">
    <h2 id="delivery-title" class="heading">Como você quer receber?</h2>

    <div class="modes" role="radiogroup" aria-labelledby="delivery-title">
      <label class="mode" :class="{ on: mode === 'delivery', off: !deliveryOn }">
        <input
          type="radio"
          name="delivery-mode"
          value="delivery"
          :checked="mode === 'delivery'"
          :disabled="!deliveryOn"
          @change="setMode('delivery')"
        />
        <span class="modeTitle">Entrega</span>
        <span class="modeHint">{{ deliveryOn ? 'No seu endereço' : 'Indisponível agora' }}</span>
      </label>
      <label class="mode" :class="{ on: mode === 'pickup', off: !pickupOn }">
        <input
          type="radio"
          name="delivery-mode"
          value="pickup"
          :checked="mode === 'pickup'"
          :disabled="!pickupOn"
          @change="setMode('pickup')"
        />
        <span class="modeTitle">Retirada</span>
        <span class="modeHint">{{ pickupOn ? 'Sem taxa de entrega' : 'Indisponível agora' }}</span>
      </label>
    </div>

    <p v-if="!deliveryOn && !pickupOn" class="notice bad" role="alert">
      A loja não está aceitando pedidos de entrega nem retirada no momento.
    </p>

    <div v-if="mode === 'pickup'" class="card pickup">
      <p class="strong">Retire na loja</p>
      <p v-if="settings?.pickupAddress">{{ settings.pickupAddress }}</p>
      <p class="muted">Pronto em cerca de {{ settings?.prepMinutes ?? 20 }} min.</p>
    </div>

    <form v-else-if="mode === 'delivery'" class="card form" novalidate @submit.prevent="onCheck">
      <div class="cepRow">
        <UiField
          label="CEP"
          required
          :model-value="cepMasked"
          :error="cepError ?? undefined"
          :hint="cepLoading ? 'Buscando endereço…' : 'Digite o CEP para preencher o endereço'"
        >
          <template #default="{ id, describedBy, invalid }">
            <input
              :id="id"
              class="control"
              inputmode="numeric"
              autocomplete="postal-code"
              maxlength="9"
              placeholder="00000-000"
              :value="cepMasked"
              :aria-invalid="invalid || undefined"
              :aria-describedby="describedBy"
              @input="onCepInput(($event.target as HTMLInputElement).value)"
            />
          </template>
        </UiField>
      </div>

      <UiField
        label="Rua"
        required
        :model-value="address.street"
        @update:model-value="set('street', $event)"
      />
      <div class="two">
        <UiField
          label="Número"
          required
          :model-value="address.number"
          @update:model-value="set('number', $event)"
        />
        <UiField
          label="Complemento"
          :model-value="address.complement"
          @update:model-value="set('complement', $event)"
        />
      </div>
      <UiField
        label="Bairro"
        required
        :model-value="address.neighborhood"
        @update:model-value="set('neighborhood', $event)"
      />
      <div class="two">
        <UiField
          label="Cidade"
          required
          :model-value="address.city"
          @update:model-value="set('city', $event)"
        />
        <UiField
          label="UF"
          required
          :model-value="address.state"
          @update:model-value="set('state', $event.toUpperCase().slice(0, 2))"
        />
      </div>
      <UiField
        label="Ponto de referência"
        hint="Ex.: portão azul, próximo à padaria"
        :model-value="reference"
        @update:model-value="setReference"
      />

      <div class="result" aria-live="polite">
        <UiSpinner v-if="loading" size="sm" label="Calculando frete" />
        <p v-else-if="error" class="notice bad" role="alert">{{ error }}</p>
        <p v-else-if="unavailableReason" class="notice bad" role="alert">{{ unavailableReason }}</p>
        <p v-else-if="quote?.available" class="notice ok">
          <template v-if="quote.zoneName">{{ quote.zoneName }} · </template>
          <strong v-if="quote.freeShipping">Frete grátis</strong>
          <strong v-else>Frete {{ formatBRL(quote.feeCents) }}</strong>
          · entrega em ~{{ quote.etaMinutes }} min
        </p>
        <p v-else-if="settings && settings.freeShippingAboveCents > 0" class="muted">
          Frete grátis em pedidos a partir de {{ formatBRL(settings.freeShippingAboveCents) }}.
        </p>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { UiField, UiSpinner } from '@/components/ui'
import type { Address, DeliveryQuote } from '@/domain'
import type { DeliveryType } from '@/domain'
import { formatBRL } from '@/utils/format'
import { formatCEP, isValidCEP, onlyDigits } from '@/utils/validation'
import { isAddressComplete, useDeliveryQuote, type AddressDraft } from './useDeliveryQuote'

/** Valor emitido por `DeliveryStep` (`v-model`). `valid` = pode avançar no checkout. */
export interface DeliverySelection {
  type: DeliveryType
  address?: Address
  reference?: string
  feeCents: number
  etaMinutes?: number
  quote?: DeliveryQuote
  valid: boolean
}

const props = defineProps<{
  tenantId: string
  subtotalCents: number
  modelValue?: DeliverySelection
}>()
const emit = defineEmits<{ 'update:modelValue': [value: DeliverySelection] }>()

const {
  quote,
  settings,
  loading,
  cepLoading,
  error,
  cepError,
  unavailableReason,
  loadSettings,
  lookupCep,
  requestQuote,
} = useDeliveryQuote(() => props.tenantId)

const mode = ref<DeliveryType>(props.modelValue?.type ?? 'delivery')
const address = reactive<AddressDraft>({ ...props.modelValue?.address })
const reference = ref(props.modelValue?.reference ?? '')

const deliveryOn = computed(() => settings.value?.deliveryEnabled ?? true)
const pickupOn = computed(() => settings.value?.pickupEnabled ?? true)
const cepMasked = computed(() => formatCEP(address.zip ?? ''))

function set<K extends keyof Address>(key: K, value: string) {
  ;(address as Record<string, string | undefined>)[key] = value
  scheduleQuote()
}

async function onCepInput(raw: string) {
  const digits = onlyDigits(raw).slice(0, 8)
  address.zip = digits
  cepError.value = null
  if (digits.length === 8 && isValidCEP(digits)) {
    const found = await lookupCep(digits)
    if (found && address.zip === digits) {
      address.street = found.street
      address.neighborhood = found.neighborhood
      address.city = found.city
      address.state = found.state
    }
  }
  scheduleQuote()
}

let timer: ReturnType<typeof setTimeout> | undefined
function scheduleQuote() {
  clearTimeout(timer)
  timer = setTimeout(onCheck, 250)
}

async function onCheck() {
  if (mode.value === 'delivery') await requestQuote(address, props.subtotalCents)
  emitValue()
}

function setReference(v: string) {
  reference.value = v
  emitValue()
}

function setMode(m: DeliveryType) {
  mode.value = m
  void onCheck()
}

function emitValue() {
  if (mode.value === 'pickup') {
    emit('update:modelValue', {
      type: 'pickup',
      feeCents: 0,
      etaMinutes: settings.value?.prepMinutes,
      valid: pickupOn.value,
    })
    return
  }
  const complete = isAddressComplete(address)
  const q = quote.value
  emit('update:modelValue', {
    type: 'delivery',
    address: complete ? { ...address } : undefined,
    reference: reference.value.trim() || undefined,
    feeCents: q?.available ? q.feeCents : 0,
    etaMinutes: q?.etaMinutes,
    quote: q ?? undefined,
    valid: complete && !!q?.available && deliveryOn.value,
  })
}

onMounted(async () => {
  await loadSettings()
  if (mode.value === 'delivery' && !deliveryOn.value && pickupOn.value) mode.value = 'pickup'
  else if (mode.value === 'pickup' && !pickupOn.value && deliveryOn.value) mode.value = 'delivery'
  await onCheck()
})

// Subtotal mudou (ex.: item adicionado/removido): refaz a cotação (mínimo / frete grátis).
watch(
  () => props.subtotalCents,
  () => {
    if (mode.value === 'delivery' && isAddressComplete(address)) scheduleQuote()
  },
)
</script>

<style scoped>
.delivery {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.heading {
  font-family: var(--font-heading);
  font-size: 1.125rem;
  font-weight: 600;
}
.modes {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem;
}
.mode {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0.875rem 1rem;
  border-radius: var(--radius);
  box-shadow: 0 0 0 1px var(--border);
  background: var(--card);
  cursor: pointer;
}
.mode input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.mode:has(input:focus-visible) {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
.mode.on {
  box-shadow: 0 0 0 2px var(--primary);
}
.mode.off {
  opacity: 0.5;
  cursor: not-allowed;
}
.modeTitle {
  font-weight: 600;
}
.modeHint,
.muted {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.card {
  padding: 1rem;
  border-radius: 1rem;
  background: var(--card);
  box-shadow: 0 0 0 1px color-mix(in oklch, var(--border) 70%, transparent);
}
.form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}
.cepRow {
  max-width: 14rem;
}
.strong {
  font-weight: 600;
}
.notice {
  padding: 0.625rem 0.875rem;
  border-radius: var(--radius);
  font-size: 0.875rem;
}
.notice.ok {
  background: color-mix(in oklch, var(--success) 14%, transparent);
  color: var(--foreground);
}
.notice.bad {
  background: color-mix(in oklch, var(--destructive) 12%, transparent);
  color: var(--destructive);
}
</style>
