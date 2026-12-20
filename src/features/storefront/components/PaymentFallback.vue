<template>
  <fieldset class="pay">
    <legend>Forma de pagamento</legend>
    <label v-for="m in methods" :key="m.value" class="opt">
      <input
        type="radio"
        name="pay-method"
        :value="m.value"
        :checked="model.method === m.value"
        @change="model = { method: m.value }"
      />
      <span>{{ m.label }}</span>
    </label>
    <UiField
      v-if="model.method === 'cash'"
      label="Troco para (opcional)"
      hint="Deixe vazio se não precisa de troco."
      :error="changeError"
    >
      <template #default="{ id, describedBy }">
        <input
          :id="id"
          class="control"
          inputmode="decimal"
          placeholder="R$ 0,00"
          :aria-describedby="describedBy"
          @input="onChange(($event.target as HTMLInputElement).value)"
        />
      </template>
    </UiField>
  </fieldset>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { UiField } from '@/components/ui'
import type { PaymentMethod } from '@/domain'
import { parseBRLToCents } from '@/utils/format'
import type { PaymentSelection } from '../registry'

const props = defineProps<{ tenantId: string; totalCents: number }>()
const model = defineModel<PaymentSelection>({ required: true })

const methods: { value: PaymentMethod; label: string }[] = [
  { value: 'pix', label: 'Pix' },
  { value: 'card', label: 'Cartão' },
  { value: 'cash', label: 'Dinheiro' },
]
const changeError = ref<string>()

function onChange(raw: string) {
  changeError.value = undefined
  if (!raw.trim()) {
    model.value = { method: 'cash' }
    return
  }
  const cents = parseBRLToCents(raw)
  if (Number.isNaN(cents) || cents < props.totalCents) {
    changeError.value = 'O valor deve ser maior ou igual ao total do pedido.'
    model.value = { method: 'cash' }
    return
  }
  model.value = { method: 'cash', changeForCents: cents }
}
</script>

<style scoped>
.pay {
  display: grid;
  gap: 0.5rem;
  border: 0;
  padding: 0;
}
legend {
  font-weight: 600;
  margin-bottom: 0.25rem;
}
.opt {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-height: 2.75rem;
  padding: 0 0.875rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
</style>
