<template>
  <fieldset class="step">
    <legend class="legend">Forma de pagamento</legend>

    <div class="options" role="radiogroup" aria-label="Forma de pagamento">
      <label v-for="m in methods" :key="m" class="opt" :class="{ on: modelValue.method === m }">
        <input
          type="radio"
          class="radio"
          :name="groupName"
          :value="m"
          :checked="modelValue.method === m"
          @change="select(m)"
        />
        <span class="optTitle">{{ METHOD_LABEL[m] }}</span>
        <span class="optHint">{{ HINT[m] }}</span>
      </label>
    </div>

    <div v-if="modelValue.method === 'cash'" class="panel">
      <CashChange
        :total-cents="totalCents"
        :model-value="modelValue.changeForCents"
        @update:model-value="patch({ changeForCents: $event })"
        @valid="cashOk = $event"
      />
    </div>

    <div v-else-if="modelValue.method === 'card'" class="panel">
      <p v-if="modelValue.card" class="saved" role="status">
        {{ CARD_BRAND_LABEL[modelValue.card.brand as CardBrand] ?? 'Cartão' }} final
        <strong>{{ modelValue.card.last4 }}</strong> pronto para uso.
        <UiButton
          size="sm"
          variant="ghost"
          @click="patch({ card: undefined, cardToken: undefined })"
        >
          Trocar cartão
        </UiButton>
      </p>
      <CardForm v-else submit-label="Usar este cartão" @submit="onCard" />
    </div>

    <p v-else-if="modelValue.method === 'pix'" class="panel note">
      O QR code e o código copia e cola aparecem após confirmar o pedido.
    </p>
  </fieldset>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import type { PaymentMethod } from '@/domain'
import { UiButton } from '@/components/ui'
import type { CardBrand } from '../lib/card'
import { CARD_BRAND_LABEL } from '../lib/card'
import { validateChangeFor } from '../lib/cash'
import CardForm, { type CardSubmit } from './CardForm.vue'
import CashChange from './CashChange.vue'
import { METHOD_LABEL } from './paymentLabels'

export interface PaymentSelection {
  method: PaymentMethod
  /** Dinheiro: valor para o qual quer troco (centavos). */
  changeForCents?: number
  /** Cartão (FAKE no mock): token + só bandeira/últimos 4. */
  cardToken?: string
  card?: { brand: string; last4: string }
}

const props = withDefaults(
  defineProps<{
    totalCents: number
    modelValue: PaymentSelection
    methods?: PaymentMethod[]
  }>(),
  { methods: () => ['pix', 'card', 'cash'] },
)
const emit = defineEmits<{
  'update:modelValue': [value: PaymentSelection]
  /** `true` quando a seleção está pronta para pagar (cartão informado, troco válido...). */
  valid: [ok: boolean]
}>()

const HINT: Record<PaymentMethod, string> = {
  pix: 'Aprovação imediata',
  card: 'Crédito ou débito (demo)',
  cash: 'Pague na entrega',
}
const groupName = useId()
const cashOk = ref(true)

const ready = computed(() => {
  const s = props.modelValue
  if (s.method === 'card') return !!s.cardToken
  if (s.method === 'cash')
    return cashOk.value && validateChangeFor(s.changeForCents, props.totalCents) === null
  return true
})
watch(ready, (v) => emit('valid', v), { immediate: true })

function patch(p: Partial<PaymentSelection>) {
  emit('update:modelValue', { ...props.modelValue, ...p })
}
function select(method: PaymentMethod) {
  emit('update:modelValue', { method })
}
function onCard(v: CardSubmit) {
  patch({ cardToken: v.cardToken, card: { brand: v.brand, last4: v.last4 } })
}
</script>

<style scoped>
.step {
  border: 0;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.75rem;
}
.legend {
  font-weight: 600;
  margin-bottom: 0.5rem;
}
.options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
  gap: 0.5rem;
}
.opt {
  position: relative;
  display: grid;
  gap: 0.125rem;
  padding: 0.75rem;
  border: 1px solid var(--border);
  border-radius: 0.75rem;
  cursor: pointer;
  background: var(--card);
}
.opt.on {
  border-color: var(--primary);
  box-shadow: 0 0 0 1px var(--primary);
}
.opt:focus-within {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
.radio {
  position: absolute;
  opacity: 0;
  inset: 0;
  cursor: pointer;
}
.optTitle {
  font-weight: 600;
}
.optHint {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.panel {
  padding-top: 0.25rem;
}
.note,
.saved {
  font-size: 0.875rem;
  color: var(--muted-foreground);
}
@media (prefers-reduced-motion: no-preference) {
  .opt {
    transition: border-color 0.2s ease-out;
  }
}
</style>
