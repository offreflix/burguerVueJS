<template>
  <form class="cardForm" novalidate @submit.prevent="submit">
    <p class="demo" role="note">
      Modo demonstração: nenhum dado de cartão é enviado ou salvo. Use o cartão de teste
      <strong>4111 1111 1111 1111</strong> (final <strong>0002</strong> simula recusa, ex.: 4000
      0000 0000 0002).
    </p>
    <UiField label="Número do cartão" :error="errors.number" required>
      <template #default="{ id, describedBy, invalid }">
        <input
          :id="id"
          class="control"
          inputmode="numeric"
          autocomplete="off"
          placeholder="0000 0000 0000 0000"
          :value="number"
          :aria-invalid="invalid || undefined"
          :aria-describedby="describedBy"
          @input="onNumber"
          @blur="touch('number')"
        />
      </template>
    </UiField>
    <p v-if="brand !== 'unknown'" class="brand" aria-live="polite">
      Bandeira: {{ CARD_BRAND_LABEL[brand] }}
    </p>
    <div class="row">
      <UiField label="Validade" :error="errors.expiry" required>
        <template #default="{ id, describedBy, invalid }">
          <input
            :id="id"
            class="control"
            inputmode="numeric"
            autocomplete="off"
            placeholder="MM/AA"
            :value="expiry"
            :aria-invalid="invalid || undefined"
            :aria-describedby="describedBy"
            @input="expiry = maskExpiry(($event.target as HTMLInputElement).value)"
            @blur="touch('expiry')"
          />
        </template>
      </UiField>
      <UiField label="CVV" :error="errors.cvv" required>
        <template #default="{ id, describedBy, invalid }">
          <input
            :id="id"
            class="control"
            inputmode="numeric"
            autocomplete="off"
            type="password"
            :maxlength="brand === 'amex' ? 4 : 3"
            :value="cvv"
            :aria-invalid="invalid || undefined"
            :aria-describedby="describedBy"
            @input="cvv = onlyDigits(($event.target as HTMLInputElement).value)"
            @blur="touch('cvv')"
          />
        </template>
      </UiField>
    </div>
    <UiButton type="submit" block :loading="loading">{{ submitLabel }}</UiButton>
  </form>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { UiButton, UiField } from '@/components/ui'
import {
  buildMockCardToken,
  CARD_BRAND_LABEL,
  detectBrand,
  maskCardNumber,
  maskExpiry,
  onlyDigits,
  validateCvv,
  validateExpiry,
  validateNumber,
  type CardBrand,
} from '../lib/card'

export interface CardSubmit {
  /** Token FAKE do mock. Nunca o número do cartão. */
  cardToken: string
  brand: CardBrand
  last4: string
}

withDefaults(defineProps<{ loading?: boolean; submitLabel?: string }>(), {
  submitLabel: 'Pagar com cartão',
})
const emit = defineEmits<{ submit: [value: CardSubmit] }>()

// Dados sensíveis vivem só neste componente e são zerados após o envio.
const number = ref('')
const expiry = ref('')
const cvv = ref('')
const touched = reactive({ number: false, expiry: false, cvv: false })

const brand = computed(() => detectBrand(number.value))
const errors = computed(() => ({
  number: touched.number ? (validateNumber(number.value) ?? undefined) : undefined,
  expiry: touched.expiry ? (validateExpiry(expiry.value) ?? undefined) : undefined,
  cvv: touched.cvv ? (validateCvv(cvv.value, brand.value) ?? undefined) : undefined,
}))

function touch(k: keyof typeof touched) {
  touched[k] = true
}
function onNumber(e: Event) {
  number.value = maskCardNumber((e.target as HTMLInputElement).value)
}

function submit() {
  touched.number = touched.expiry = touched.cvv = true
  if (
    validateNumber(number.value) ||
    validateExpiry(expiry.value) ||
    validateCvv(cvv.value, brand.value)
  )
    return
  const value: CardSubmit = {
    cardToken: buildMockCardToken(brand.value, number.value),
    brand: brand.value,
    last4: onlyDigits(number.value).slice(-4),
  }
  number.value = expiry.value = cvv.value = ''
  touched.number = touched.expiry = touched.cvv = false
  emit('submit', value)
}
</script>

<style scoped>
.cardForm {
  display: grid;
  gap: 0.75rem;
}
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}
.demo {
  font-size: 0.8125rem;
  padding: 0.5rem 0.75rem;
  border: 1px dashed var(--border);
  border-radius: 0.5rem;
  color: var(--muted-foreground);
}
.brand {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
</style>
